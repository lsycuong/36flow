import { basename } from 'node:path'
import { Injectable, Logger } from '@nestjs/common'
import { AppException, CommonResponse, ResponseCode } from '@yikart/common'
import { AssetType } from '@yikart/mongodb'
import axios, { AxiosRequestConfig } from 'axios'
import sharp from 'sharp'
import { config } from '../../../config'

interface UploadSignResult {
  id: string
  path: string
  url: string
  uploadUrl: string
}

export interface UploadMediaOptions {
  maxWidth?: number
  maxHeight?: number
  maxShortEdge?: number
  maxLongEdge?: number
  forceFormat?: 'jpeg' | 'png' | 'webp'
}

export interface PlatformMediaDimensionRule {
  maxWidth?: number
  maxHeight?: number
  maxShortEdge?: number
  maxLongEdge?: number
  minImages?: number
  forceFormat?: 'jpeg' | 'png' | 'webp'
}

export function resolvePlatformMediaDimensionRules(platformOrPlatforms?: string | string[]): PlatformMediaDimensionRule {
  const platforms = (Array.isArray(platformOrPlatforms) ? platformOrPlatforms : [platformOrPlatforms || ''])
    .map(p => String(p).toLowerCase().trim())
    .filter(Boolean)

  // 1. TikTok: strictly short edge <= 1080px, long edge <= 1920px (9:16 max), min 2 images for photo posts, JPEG/WebP format
  if (platforms.some(p => p.includes('tiktok'))) {
    return {
      maxWidth: 1080,
      maxHeight: 1920,
      maxShortEdge: 1080,
      maxLongEdge: 1920,
      minImages: 2,
      forceFormat: 'jpeg',
    }
  }

  // 2. Instagram & Threads: max recommended 1440px width, max 1800px height (Instagram API limit is 1440px)
  if (platforms.some(p => p.includes('instagram') || p.includes('threads'))) {
    return {
      maxWidth: 1440,
      maxHeight: 1800,
      maxShortEdge: 1440,
      maxLongEdge: 1800,
      forceFormat: 'jpeg',
    }
  }

  // 3. Pinterest: standard width <= 1200px, height <= 1800px (2:3 aspect ratio)
  if (platforms.some(p => p.includes('pinterest'))) {
    return {
      maxWidth: 1200,
      maxHeight: 1800,
      maxLongEdge: 1800,
    }
  }

  // 4. RedNote (XHS), Douyin, Kwai: <= 1440px width, <= 1920px height
  if (platforms.some(p => p.includes('xhs') || p.includes('rednote') || p.includes('douyin') || p.includes('kwai'))) {
    return {
      maxWidth: 1440,
      maxHeight: 1920,
      maxShortEdge: 1440,
      maxLongEdge: 1920,
    }
  }

  // 5. Facebook, Twitter/X, LinkedIn, YouTube, WeChat, Bilibili, Google Business, or general fallback:
  // Cap at 1920px (Full HD standard) so that 4K / phone camera photos (3000-4000px) are downscaled safely
  return {
    maxWidth: 1920,
    maxHeight: 1920,
    maxLongEdge: 1920,
  }
}

@Injectable()
export class RelayClientService {
  private readonly logger = new Logger(RelayClientService.name)

  get enabled() {
    return !!config.relay
  }

  async get<T>(path: string, params?: Record<string, any>, apiKey?: string): Promise<T> {
    return this.request<T>({ method: 'GET', url: path, params }, apiKey)
  }

  async post<T>(path: string, data?: unknown, apiKey?: string): Promise<T> {
    return this.request<T>({ method: 'POST', url: path, data }, apiKey)
  }

  async patch<T>(path: string, data?: unknown, apiKey?: string): Promise<T> {
    return this.request<T>({ method: 'PATCH', url: path, data }, apiKey)
  }

  async delete<T>(path: string, data?: unknown, apiKey?: string): Promise<T> {
    return this.request<T>({ method: 'DELETE', url: path, data }, apiKey)
  }

  async uploadFileFromLocalUrl(localUrl: string, options?: UploadMediaOptions, apiKey?: string): Promise<string> {
    const isRelayCdn = localUrl.includes('assets.aitoearn.ai')
    const hasResizeOptions = Boolean(
      options?.maxWidth || options?.maxHeight || options?.maxShortEdge || options?.maxLongEdge || options?.forceFormat
    )
    if (isRelayCdn && !hasResizeOptions) {
      return localUrl
    }

    const fileResponse = await axios.get(localUrl, { responseType: 'arraybuffer' })
    let buffer = Buffer.from(fileResponse.data as ArrayBuffer)
    let contentType = (fileResponse.headers['content-type'] as string) || 'application/octet-stream'

    const isImage = contentType.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|tiff)$/i.test(new URL(localUrl).pathname)
    let imageFormat: string | undefined
    if (isImage) {
      try {
        const metadata = await sharp(buffer).metadata()
        imageFormat = metadata.format
        const currentWidth = metadata.width ?? 0
        const currentHeight = metadata.height ?? 0

        const maxShortEdge = options?.maxShortEdge
        const maxLongEdge = options?.maxLongEdge
        const maxWidth = options?.maxWidth
        const maxHeight = options?.maxHeight

        const currentShortEdge = Math.min(currentWidth, currentHeight)
        const currentLongEdge = Math.max(currentWidth, currentHeight)

        let scale = 1

        if (maxShortEdge && currentShortEdge > maxShortEdge) {
          scale = Math.min(scale, maxShortEdge / currentShortEdge)
        }
        if (maxLongEdge && currentLongEdge > maxLongEdge) {
          scale = Math.min(scale, maxLongEdge / currentLongEdge)
        }
        if (maxWidth && currentWidth > maxWidth) {
          scale = Math.min(scale, maxWidth / currentWidth)
        }
        if (maxHeight && currentHeight > maxHeight) {
          scale = Math.min(scale, maxHeight / currentHeight)
        }

        const targetWidth = Math.round(currentWidth * scale)
        const targetHeight = Math.round(currentHeight * scale)

        const forceJpeg = options?.forceFormat === 'jpeg'
        const needsResize = targetWidth !== currentWidth || targetHeight !== currentHeight
        const needsFormatConvert = forceJpeg && metadata.format !== 'jpeg'

        if (needsResize || needsFormatConvert) {
          let sharpInst = sharp(buffer)
          if (needsResize) {
            sharpInst = sharpInst.resize(targetWidth, targetHeight, {
              fit: 'inside',
              withoutEnlargement: true,
            })
          }
          if (forceJpeg || metadata.format === 'jpeg') {
            sharpInst = sharpInst.jpeg({ quality: 90 })
            contentType = 'image/jpeg'
          } else if (metadata.format === 'png') {
            sharpInst = sharpInst.png({ quality: 90 })
            contentType = 'image/png'
          } else if (metadata.format === 'webp') {
            sharpInst = sharpInst.webp({ quality: 90 })
            contentType = 'image/webp'
          } else {
            sharpInst = sharpInst.jpeg({ quality: 90 })
            contentType = 'image/jpeg'
          }
          buffer = Buffer.from(await sharpInst.toBuffer())
          imageFormat = contentType.split('/')[1]
          this.logger.log(`Optimized image ${localUrl} from ${currentWidth}x${currentHeight} to ${targetWidth}x${targetHeight} (${contentType})`)
        } else if (isRelayCdn) {
          return localUrl
        }
      } catch (err: any) {
        this.logger.warn(`Failed to inspect/resize image ${localUrl}: ${err.message}`)
        if (isRelayCdn) {
          return localUrl
        }
      }
    } else if (isRelayCdn) {
      return localUrl
    }

    const originalName = basename(new URL(localUrl).pathname) || 'media'
    let filename = originalName
    if (isImage) {
      const format = (imageFormat || contentType.split('/')[1]?.split(';')[0] || 'jpeg').toLowerCase()
      filename = `${originalName.replace(/\.[^./]+$/, '') || 'image'}.${format === 'jpeg' ? 'jpg' : format}`
    }

    const signResult = await this.post<UploadSignResult>('/assets/uploadSign', {
      filename,
      type: AssetType.PublishMedia,
      size: buffer.length,
    }, apiKey)

    if (!signResult?.uploadUrl) {
      throw new AppException(ResponseCode.RelayServerUnavailable)
    }

    await axios.put(signResult.uploadUrl, buffer, {
      headers: { 'Content-Type': contentType },
    })

    await this.post(`/assets/${signResult.id}/confirm`, {}, apiKey)

    return signResult.url
  }

  private async request<T>(options: AxiosRequestConfig, apiKey?: string): Promise<T> {
    if (!config.relay) {
      throw new AppException(ResponseCode.RelayServerUnavailable)
    }

    try {
      const response = await axios<CommonResponse<T>>({
        ...options,
        url: `${config.relay.serverUrl}${options.url}`,
        headers: {
          ...options.headers,
          'x-api-key': apiKey || (options.headers?.['x-api-key'] as string) || config.relay.apiKey,
        },
      })
      if (response.data.code !== 0) {
        const issues = (response.data.data as any)?.issues
        const issueMessages = Array.isArray(issues)
          ? issues.map((issue: any) => issue?.message || issue?.code).filter(Boolean)
          : []
        const errMsg = response.data.message || `Relay error (code ${response.data.code})`
        const detailedMsg = issueMessages.length > 0 ? `${errMsg}: ${issueMessages.join(', ')}` : errMsg
        this.logger.error({ message: 'Relay API returned error', url: options.url, code: response.data.code, relayMessage: detailedMsg })
        throw new Error(detailedMsg)
      }
      return response.data.data as T
    }
    catch (error: any) {
      if (error instanceof Error && error.message && !('isAxiosError' in error)) {
        throw error
      }
      const remoteMsg = error?.response?.data?.message
      const remoteData = error?.response?.data?.data
      if (remoteMsg) {
        let detailedMsg = remoteMsg
        if (remoteData?.issues && Array.isArray(remoteData.issues)) {
          const issueStrs = remoteData.issues.map((it: any) => it.message || it.code || JSON.stringify(it)).filter(Boolean)
          if (issueStrs.length > 0) {
            detailedMsg = `${remoteMsg}: ${issueStrs.join(', ')}`
          }
        }
        this.logger.error({ message: 'Relay HTTP error', url: options.url, detailedMsg, remoteData })
        throw new Error(detailedMsg)
      }
      this.logger.error(error, `Relay request failed: ${options.url}`)
      throw new AppException(ResponseCode.RelayServerUnavailable)
    }
  }
}
