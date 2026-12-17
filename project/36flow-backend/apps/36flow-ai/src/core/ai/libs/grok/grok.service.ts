import { Injectable, Logger } from '@nestjs/common'
import axios, { AxiosInstance, AxiosResponse } from 'axios'
import { AiAvailabilityService } from '../../../ai-availability'
import { GrokConfig } from './grok.config'
import {
  GrokCreateVideoRequest,
  GrokCreateVideoResponse,
  GrokEditVideoRequest,
  GrokGetVideoStatusResponse,
  GrokVideoTaskStatus,
} from './grok.interface'

@Injectable()
export class GrokLibService {
  private readonly logger = new Logger(GrokLibService.name)
  private readonly httpClient: AxiosInstance

  constructor(
    private readonly config: GrokConfig,
    private readonly aiAvailability: AiAvailabilityService,
  ) {
    this.httpClient = this._createHttpClient()
  }

  private async withAvailability<T>(operation: string, fn: () => Promise<T>, model?: string): Promise<T> {
    return this.aiAvailability.execute(
      { provider: 'grok', operation, model },
      fn,
    )
  }

  private _createHttpClient(): AxiosInstance {
    const rawBaseURL = this.config.proxyUrl
      ? `${this.config.proxyUrl}/${this.config.baseUrl}`
      : this.config.baseUrl

    // Normalize: strip trailing slash and /v1 so endpoints like '/v1/videos' resolve to 'https://vietcod.com/v1/videos' instead of '/v1/v1/videos'
    const baseURL = (rawBaseURL || '').replace(/\/+$/, '').replace(/\/v1$/, '')

    return axios.create({
      baseURL,
      timeout: 60000,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
    })
  }

  async createVideo(request: GrokCreateVideoRequest): Promise<GrokCreateVideoResponse> {
    return this.withAvailability('createVideo', async () => {
      const payload: Record<string, any> = {
        model: request.model,
        prompt: request.prompt,
        messages: [
          {
            role: 'user',
            content: request.prompt,
          },
        ],
        temperature: 0.7,
      }
      if (request.duration) {
        payload['duration'] = request.duration
        payload['seconds'] = String(request.duration)
      }
      if (request.aspect_ratio) {
        payload['aspect_ratio'] = request.aspect_ratio
        payload['ratio'] = request.aspect_ratio
      }
      if (request.resolution) payload['resolution'] = request.resolution

      const imageUrl = typeof request.image === 'string'
        ? request.image
        : (request.image as any)?.url
      if (imageUrl) {
        payload['image'] = imageUrl
      }
      if (request.reference_images) payload['reference_images'] = request.reference_images

      // Vietcod / NewAPI uses OpenAI Video protocol: POST /v1/videos
      const response: AxiosResponse<any> = await this.httpClient.post(
        '/v1/videos',
        payload,
      )
      const data = response.data || {}
      return {
        request_id: data.request_id || data.id || data.task_id || '',
        ...data,
      }
    }, request.model)
  }

  async editVideo(request: GrokEditVideoRequest): Promise<GrokCreateVideoResponse> {
    return this.withAvailability('editVideo', async () => {
      this.logger.log({ path: '--------GrokLibService editVideo request----------', request })
      const response: AxiosResponse<GrokCreateVideoResponse> = await this.httpClient.post(
        '/v1/videos/edits',
        request,
      )
      return response.data
    }, request.model)
  }

  async getVideoStatus(requestId: string): Promise<GrokGetVideoStatusResponse> {
    return this.withAvailability('getVideoStatus', async () => {
      const response: AxiosResponse<any> = await this.httpClient.get(
        `/v1/videos/${requestId}`,
      )
      const data = response.data || {}
      const videoUrl =
        data.video?.url ||
        data.video_url ||
        data.url ||
        (Array.isArray(data.data) && data.data[0]?.url) ||
        data.data?.url

      let mappedStatus = GrokVideoTaskStatus.Pending
      const rawStatus = String(data.status || '').toLowerCase()
      if (rawStatus === 'completed' || rawStatus === 'success' || rawStatus === 'done') {
        mappedStatus = GrokVideoTaskStatus.Done
      } else if (rawStatus === 'failed' || rawStatus === 'failure' || rawStatus === 'error') {
        mappedStatus = GrokVideoTaskStatus.Failed
      } else if (rawStatus === 'expired') {
        mappedStatus = GrokVideoTaskStatus.Expired
      }

      return {
        request_id: data.request_id || data.id || requestId,
        status: mappedStatus,
        model: data.model,
        video: videoUrl ? { url: videoUrl, duration: data.duration ?? 5, respect_moderation: true } : data.video,
        error: data.error,
        ...data,
      }
    })
  }
}
