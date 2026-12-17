import { Injectable } from '@nestjs/common'
import { AxiosRequestConfig } from 'axios'
import {
  CreateDraftGenerationResponse,
  CreateDraftV2Request,
  CreateImageTextDraftRequest,
  DraftGenerationTaskResponse,
  GetDraftTaskRequest,
} from '../interfaces'
import { BaseService } from './base.service'

@Injectable()
export class AiService extends BaseService {
  async createDraftV2(data: CreateDraftV2Request): Promise<CreateDraftGenerationResponse> {
    const url = `/internal/ai/draft-generation/v2`
    const config: AxiosRequestConfig = {
      method: 'POST',
      data,
    }
    return this.request<CreateDraftGenerationResponse>(url, config)
  }

  async createImageTextDraft(data: CreateImageTextDraftRequest): Promise<CreateDraftGenerationResponse> {
    const url = `/internal/ai/draft-generation/image-text`
    const config: AxiosRequestConfig = {
      method: 'POST',
      data,
    }
    return this.request<CreateDraftGenerationResponse>(url, config)
  }

  async getDraftTask(data: GetDraftTaskRequest): Promise<DraftGenerationTaskResponse> {
    const url = `/internal/ai/draft-generation/task`
    const config: AxiosRequestConfig = {
      method: 'POST',
      data,
    }
    return this.request<DraftGenerationTaskResponse>(url, config)
  }

  async planCampaign(data: Record<string, any>): Promise<any> {
    const url = `/internal/ai/campaign/plan`
    const config: AxiosRequestConfig = {
      method: 'POST',
      data,
      timeout: 300000,
    }
    return this.request<any>(url, config)
  }

  async generateAgentPost(data: Record<string, any>): Promise<any> {
    const url = `/internal/ai/agent/generate-post`
    const config: AxiosRequestConfig = {
      method: 'POST',
      data,
      timeout: 1800000,
    }
    return this.request<any>(url, config)
  }

  async generateCommentReply(data: {
    commentContent: string
    platform?: string
    promptTone?: string
    customPrompt?: string
    postContext?: string
    brandContext?: string
    userId?: string
  }): Promise<{ replyText: string, modelUsed: string }> {
    const url = `/ai/comment-reply/generate`
    const config: AxiosRequestConfig = {
      method: 'POST',
      data,
    }
    return this.request<{ replyText: string, modelUsed: string }>(url, config)
  }
}
