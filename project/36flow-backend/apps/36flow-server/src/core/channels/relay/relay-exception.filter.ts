import type { AssetsConfig } from '@yikart/assets'
import type { Method } from 'axios'
import type { Request, Response } from 'express'
import {
  ArgumentsHost,
  Catch,
  Logger,
} from '@nestjs/common'
import { AppException, GlobalExceptionFilter, ResponseCode } from '@yikart/common'
import axios from 'axios'
import { concatMap, from, of } from 'rxjs'
import { z } from 'zod'
import { relayConfigSchema } from '../../../config'
import { RelayAccountException } from './relay-account.exception'
import { RelayAuthException } from './relay-auth.exception'
import { RelayClientService, resolvePlatformMediaDimensionRules, type PlatformMediaDimensionRule, type UploadMediaOptions } from './relay-client.service'
import { RelayKeyService } from './relay-key.service'

type RelayConfig = z.infer<typeof relayConfigSchema>

@Catch(RelayAccountException, RelayAuthException)
export class RelayExceptionFilter extends GlobalExceptionFilter<unknown> {
  protected override readonly logger = new Logger(RelayExceptionFilter.name)
  private readonly localUrlPrefixes: string[]

  constructor(
    private readonly relayConfig: RelayConfig | undefined,
    private readonly assetsConfig: AssetsConfig | undefined,
    private readonly relayClientService: RelayClientService | undefined,
    private readonly relayKeyService?: RelayKeyService,
  ) {
    super()
    this.localUrlPrefixes = []
    if (assetsConfig?.endpoint && !assetsConfig.endpoint.includes('cloudflarestorage.com') && !assetsConfig.endpoint.includes('amazonaws.com')) {
      this.localUrlPrefixes.push(assetsConfig.endpoint.replace(/\/+$/, ''))
    }
    if (assetsConfig?.cdnEndpoint) {
      this.localUrlPrefixes.push(assetsConfig.cdnEndpoint.replace(/\/+$/, ''))
    }
  }

  override catch(exception: RelayAccountException | RelayAuthException, host: ArgumentsHost) {
    if (!this.relayConfig) {
      return super.catch(exception, host)
    }

    return from(this.handleRelay(exception, host)).pipe(concatMap(v => v || of(v)))
  }

  private async handleRelay(exception: RelayAccountException | RelayAuthException, host: ArgumentsHost) {
    const relayConfig = this.relayConfig!
    try {
      const ctx = host.switchToHttp()
      const request = ctx.getRequest<Request & { user?: { id?: string } }>()
      const response = ctx.getResponse<Response>()

      const forwardHeaders = await this.buildForwardHeaders(request)

      let targetUrl: string
      let targetBody: unknown

      if (exception instanceof RelayAccountException) {
        targetUrl = `${relayConfig.serverUrl}${request.originalUrl}`
        let targetBodyText = request.body ? JSON.stringify(request.body) : undefined
        for (const [originalAccountId, relayAccountRef] of exception.accountIdMap) {
          targetUrl = targetUrl.replaceAll(originalAccountId, relayAccountRef)
          if (targetBodyText) {
            targetBodyText = targetBodyText.replaceAll(originalAccountId, relayAccountRef)
          }
        }
        targetBody = targetBodyText ? JSON.parse(targetBodyText) : undefined

        const platforms: string[] = []
        const targetItems = (targetBody as any)?.items || (request.body as any)?.items
        if (Array.isArray(targetItems)) {
          for (const it of targetItems) {
            if (it?.platform) platforms.push(String(it.platform))
          }
        }
        if (request.originalUrl) {
          platforms.push(request.originalUrl)
        }
        const dimensionRules = resolvePlatformMediaDimensionRules(platforms)

        targetBody = await this.replaceLocalUrls(targetBody, dimensionRules, platforms, dimensionRules)
      }
      else {
        const userId = request.user?.id
        const callbackUrl = new URL(relayConfig.callbackUrl)
        if (userId) {
          callbackUrl.searchParams.set('userId', userId)
        }
        // Forward the local groupId through the callback so the relay callback can
        // place the resulting account into the requested group. The local groupId
        // is not meaningful to the relay server, so it is stripped from the proxied
        // request below.
        const groupId = this.extractGroupId(request)
        if (groupId) {
          callbackUrl.searchParams.set('groupId', groupId)
        }
        const callbackUrlStr = callbackUrl.toString()

        const isGet = request.method.toUpperCase() === 'GET'
        if (isGet) {
          const url = new URL(`${relayConfig.serverUrl}${request.originalUrl}`)
          url.searchParams.delete('groupId')
          url.searchParams.set('callbackUrl', callbackUrlStr)
          targetUrl = url.toString()
          targetBody = undefined
        }
        else {
          const body = {
            ...request.body,
            callbackUrl: callbackUrlStr,
          }
          delete body.groupId
          targetUrl = `${relayConfig.serverUrl}${request.originalUrl}`
          targetBody = body
        }
      }

      try {
        this.logger.debug({
          method: request.method as Method,
          url: targetUrl,
          data: targetBody,
          headers: forwardHeaders,
        })

        const items = (targetBody as any)?.items
        const isFlowChunkable
          = request.method.toUpperCase() === 'POST'
            && request.originalUrl?.includes('/channels/publish/flows')
            && Array.isArray(items)
            && items.length > 2

        if (isFlowChunkable) {
          const chunkSize = 2
          const mergedTasks: unknown[] = []
          let lastStatus = 200
          let lastData: any = null

          for (let i = 0; i < items.length; i += chunkSize) {
            const chunkBody = { ...(targetBody as Record<string, unknown>), items: items.slice(i, i + chunkSize) }
            const chunkRes = await axios({
              method: 'POST',
              url: targetUrl,
              data: chunkBody,
              headers: forwardHeaders,
              validateStatus: () => true,
            })
            lastStatus = chunkRes.status
            lastData = chunkRes.data
            const chunkTasks = chunkRes.data?.data?.tasks ?? chunkRes.data?.tasks
            if (Array.isArray(chunkTasks)) {
              mergedTasks.push(...chunkTasks)
            }
          }

          if (mergedTasks.length > 0 && lastData && typeof lastData === 'object') {
            if (lastData.data && typeof lastData.data === 'object') {
              lastData.data.tasks = mergedTasks
            }
            else {
              lastData.tasks = mergedTasks
            }
            lastStatus = 200
          }

          response.status(lastStatus).json(lastData)
          return
        }

        const proxyResponse = await axios({
          method: request.method as Method,
          url: targetUrl,
          data: targetBody,
          headers: forwardHeaders,
          validateStatus: () => true,
        })
        this.logger.debug({
          proxyResponse
        })

        response.status(proxyResponse.status).json(proxyResponse.data)
      }
      catch (error) {
        this.logger.error(error, 'Relay proxy request failed')
        return super.catch(new AppException(ResponseCode.RelayServerUnavailable), host)
      }
    }
    catch (error) {
      this.logger.error(error, 'Relay exception filter failed')
      return super.catch(error as Error, host)
    }
  }

  private async replaceLocalUrls(
    body: unknown,
    options?: UploadMediaOptions,
    platforms?: string[],
    dimensionRules?: PlatformMediaDimensionRule,
  ): Promise<unknown> {
    if (!body || !this.relayClientService) {
      return body
    }

    const bodyObj = body as any
    const urlMap = new Map<string, string>()
    const urlsToProcess: string[] = []

    if (Array.isArray(bodyObj.content?.media)) {
      for (const m of bodyObj.content.media) {
        if (m?.url && typeof m.url === 'string') {
          urlsToProcess.push(m.url)
        }
      }
    }
    if (bodyObj.content?.cover?.url && typeof bodyObj.content.cover.url === 'string') {
      urlsToProcess.push(bodyObj.content.cover.url)
    }

    if (Array.isArray(bodyObj.items)) {
      for (const item of bodyObj.items) {
        if (Array.isArray(item?.overrides?.media)) {
          for (const m of item.overrides.media) {
            if (m?.url && typeof m.url === 'string') {
              urlsToProcess.push(m.url)
            }
          }
        }
        if (item?.overrides?.cover?.url && typeof item.overrides.cover.url === 'string') {
          urlsToProcess.push(item.overrides.cover.url)
        }
      }
    }

    let bodyStr = JSON.stringify(body)
    if (this.localUrlPrefixes.length > 0) {
      const urlPattern = new RegExp(
        `(${this.localUrlPrefixes.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})/[^"\\s]+`,
        'g',
      )
      const matched = bodyStr.match(urlPattern) || []
      urlsToProcess.push(...matched)
    }

    const uniqueUrls = [...new Set(urlsToProcess)]

    for (const rawUrl of uniqueUrls) {
      try {
        let downloadUrl = rawUrl
        const cdnPrefix = this.assetsConfig?.cdnEndpoint?.replace(/\/+$/, '')
        const endpointPrefix = this.assetsConfig?.endpoint?.replace(/\/+$/, '')
        if (cdnPrefix && endpointPrefix && rawUrl.startsWith(cdnPrefix)) {
          if (!endpointPrefix.includes('cloudflarestorage.com') && !endpointPrefix.includes('amazonaws.com')) {
            const bucket = this.assetsConfig?.bucketName || ''
            const internalBase = `${endpointPrefix}${bucket ? `/${bucket}` : ''}`
            downloadUrl = rawUrl.replace(cdnPrefix, internalBase)
          }
        }
        if (cdnPrefix && endpointPrefix && rawUrl.startsWith(endpointPrefix)) {
          const bucket = this.assetsConfig?.bucketName || ''
          const internalBase = `${endpointPrefix}${bucket ? `/${bucket}` : ''}`
          downloadUrl = rawUrl.replace(internalBase, cdnPrefix).replace(endpointPrefix, cdnPrefix)
        }

        const relayUrl = await this.relayClientService.uploadFileFromLocalUrl(downloadUrl, options)
        if (relayUrl && relayUrl !== rawUrl) {
          urlMap.set(rawUrl, relayUrl)
        }
      }
      catch (err: any) {
        this.logger.warn({ rawUrl, err: err.message }, 'Failed to replace local url for relay')
      }
    }

    for (const [origUrl, relayUrl] of urlMap.entries()) {
      bodyStr = bodyStr.replaceAll(origUrl, relayUrl)
    }

    let parsedResult: any
    try {
      parsedResult = JSON.parse(bodyStr)
    } catch {
      return body
    }

    // TikTok photo post compliance: requires at least 2 images
    const hasTikTok = platforms?.some(p => p.toLowerCase().includes('tiktok'))
    if (hasTikTok && Array.isArray(parsedResult?.content?.media)) {
      const isVideo = parsedResult.content.media[0]?.type === 'video' || Boolean(parsedResult.content.video)
      if (!isVideo && parsedResult.content.media.length === 1) {
        this.logger.log('Duplicating single image for TikTok photo post in relay proxy')
        parsedResult.content.media.push({ ...parsedResult.content.media[0] })
      }
    }

    // Ensure TikTok item options include auto_add_music if not set
    if (hasTikTok && Array.isArray(parsedResult?.items)) {
      for (const it of parsedResult.items) {
        if (String(it?.platform || '').toLowerCase().includes('tiktok')) {
          it.option = {
            ...(it.option || {}),
            auto_add_music: it.option?.auto_add_music ?? true,
          }
        }
      }
    }

    return parsedResult
  }

  private async buildForwardHeaders(request: Request & { user?: { id?: string } }): Promise<Record<string, string>> {
    const forwardHeaders: Record<string, string> = {}
    for (const [key, value] of Object.entries(request.headers)) {
      if (key === 'authorization' || key === 'host' || key === 'content-length') {
        continue
      }
      if (typeof value === 'string') {
        forwardHeaders[key] = value
      }
    }
    let apiKey = this.relayConfig!.apiKey
    const userId = request.user?.id
    if (userId && this.relayKeyService) {
      try {
        const resolvedKey = await this.relayKeyService.getOrAssignKeyForUser(userId)
        if (resolvedKey) {
          apiKey = resolvedKey
        }
      }
      catch (err) {
        this.logger.warn(`Failed to resolve user relay API key for ${userId}: ${(err as Error)?.message}`)
      }
    }
    forwardHeaders['x-api-key'] = apiKey
    return forwardHeaders
  }

  private extractGroupId(request: Request & { body?: { groupId?: unknown } }): string | undefined {
    const queryGroupId = request.query?.['groupId']
    if (typeof queryGroupId === 'string' && queryGroupId) {
      return queryGroupId
    }
    const bodyGroupId = request.body?.['groupId']
    if (typeof bodyGroupId === 'string' && bodyGroupId) {
      return bodyGroupId
    }
    return undefined
  }
}
