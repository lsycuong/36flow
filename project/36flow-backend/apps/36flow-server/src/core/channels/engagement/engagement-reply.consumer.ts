import type { Job } from 'bullmq'
import type { EngagementReplyToCommentData } from '@yikart/36flow-queue'
import type { AccountType } from '@yikart/common'
import { Processor, WorkerHost } from '@nestjs/bullmq'
import { Injectable, Logger } from '@nestjs/common'
import { AiClientService } from '@yikart/36flow-ai-client'
import { QueueName } from '@yikart/36flow-queue'
import { ReplyCommentRecordRepository } from '@yikart/channel-db'
import { BrandRepository, PublishRecordRepository, UserRepository } from '@yikart/mongodb'
import { Optional } from '@nestjs/common'
import { EngagementService } from './engagement.service'

export const CREDIT_COST_PER_REPLY = 50

@Injectable()
@Processor(QueueName.EngagementReplyToComment)
export class EngagementReplyConsumer extends WorkerHost {
  private readonly logger = new Logger(EngagementReplyConsumer.name)

  constructor(
    private readonly engagementService: EngagementService,
    private readonly replyCommentRecordRepository: ReplyCommentRecordRepository,
    private readonly aiClientService: AiClientService,
    private readonly userRepository: UserRepository,
    @Optional() private readonly publishRecordRepository?: PublishRecordRepository,
    @Optional() private readonly brandRepository?: BrandRepository,
  ) {
    super()
  }

  async process(job: Job<EngagementReplyToCommentData>) {
    const data = job.data
    this.logger.log(`[EngagementReplyConsumer] Processing auto-reply for comment ${data.parentCommentId} on platform ${data.platform}`)

    try {
      // 1. Kiểm tra số dư người dùng (tối thiểu 50 credits)
      const currentCredits = await this.userRepository.getCredits(data.userId)
      if ((currentCredits ?? 0) < CREDIT_COST_PER_REPLY) {
        this.logger.warn(`[EngagementReplyConsumer] User ${data.userId} has insufficient credits (${currentCredits} < ${CREDIT_COST_PER_REPLY}). Skipping auto-reply.`)
        return
      }

      // 3. Tự động lấy ngữ cảnh bài viết gốc từ PublishRecord (Tiêu đề, nội dung, hashtag)
      let postContext = data.postContext
      let customPrompt = data.customPrompt
      let brandId = data.brandId

      if (!postContext && this.publishRecordRepository) {
        try {
          const pubRecord = await this.publishRecordRepository.getByAccountTypeAndPlatformWorkId(
            data.platform as AccountType,
            data.platformWorkId,
          ) || await (this.publishRecordRepository as any).model.findOne({
            $or: [
              { platformWorkId: data.platformWorkId },
              { dataId: data.platformWorkId },
              { workLink: { $regex: data.platformWorkId, $options: 'i' } },
            ],
          }).exec()

          if (pubRecord) {
            const parts: string[] = []
            if (pubRecord.title) parts.push(`Post Title: ${pubRecord.title}`)
            if (pubRecord.desc) parts.push(`Post Content: ${pubRecord.desc}`)
            if (pubRecord.topics?.length) parts.push(`Topics/Hashtags: #${pubRecord.topics.join(' #')}`)
            postContext = parts.join('\n')

            if (!customPrompt && pubRecord.option?.autoReplySettings?.customPrompt) {
              customPrompt = pubRecord.option.autoReplySettings.customPrompt
            }
            if (!brandId && (pubRecord.option?.brandId || pubRecord.option?.autoReplySettings?.brandId)) {
              brandId = pubRecord.option.brandId || pubRecord.option.autoReplySettings.brandId
            }
          }
        }
        catch (pubErr) {
          this.logger.warn(`[EngagementReplyConsumer] Error fetching PublishRecord context: ${pubErr}`)
        }
      }

      // 4. Automatically retrieve Brand DNA & Identity Guidelines
      let brandContext = ''
      if (this.brandRepository) {
        try {
          let brand = null
          if (brandId) {
            brand = await this.brandRepository.findOneByIdAndUserId(brandId, data.userId)
          }
          if (!brand) {
            brand = await this.brandRepository.findDefaultByUserId(data.userId)
          }

          if (brand) {
            const brandParts: string[] = []
            brandParts.push(`Brand Name: ${brand.name}`)
            if (brand.tagline) brandParts.push(`Tagline: ${brand.tagline}`)
            if (brand.description) brandParts.push(`Description: ${brand.description}`)
            if (brand.toneOfVoice) brandParts.push(`Tone of Voice: ${brand.toneOfVoice}`)
            if (brand.targetAudience) brandParts.push(`Target Audience: ${brand.targetAudience}`)
            if (brand.brandDna?.personality) brandParts.push(`Brand Personality: ${brand.brandDna.personality}`)
            if (brand.brandDna?.positioning) brandParts.push(`Brand Positioning: ${brand.brandDna.positioning}`)
            if (brand.allowedWords?.length) brandParts.push(`Preferred/Allowed Words: ${brand.allowedWords.join(', ')}`)
            if (brand.prohibitedWords?.length) brandParts.push(`Prohibited/Forbidden Words (STRICTLY FORBIDDEN): ${brand.prohibitedWords.join(', ')}`)
            brandContext = brandParts.join('\n')
          }
        }
        catch (brandErr) {
          this.logger.warn(`[EngagementReplyConsumer] Error fetching Brand DNA: ${brandErr}`)
        }
      }

      // 5. Gọi microservice `36flow-ai` với đầy đủ Ngữ cảnh bài viết, Brand DNA và Kịch bản CTA
      const aiResponse = await this.aiClientService.ai.generateCommentReply({
        commentContent: data.commentContent,
        platform: data.platform,
        promptTone: data.promptTone,
        customPrompt,
        postContext,
        brandContext,
        userId: data.userId,
      })
      const replyText = aiResponse.replyText

      this.logger.log(`[EngagementReplyConsumer] AI generated reply using model ${aiResponse.modelUsed}: "${replyText}"`)

      // 4. Đăng câu trả lời trực tiếp lên Mạng xã hội thông qua EngagementService
      await this.engagementService.createComment(
        data.userId,
        data.accountId,
        data.platform as AccountType,
        data.platformWorkId,
        replyText,
        data.parentCommentId,
      )

      // 5. Trừ đúng 50 credits cho lượt phản hồi thành công
      await this.userRepository.deductCredits(data.userId, CREDIT_COST_PER_REPLY)
      this.logger.log(`[EngagementReplyConsumer] Deducted ${CREDIT_COST_PER_REPLY} credits from user ${data.userId} for auto-replying to comment ${data.parentCommentId}`)

      // 6. Ghi nhận lịch sử vào MongoDB
      await this.replyCommentRecordRepository.add({
        userId: data.userId,
        accountId: data.accountId,
        type: data.platform as AccountType,
        worksId: data.platformWorkId,
        commentId: data.parentCommentId,
        commentContent: data.commentContent,
        replyContent: replyText,
      })

      this.logger.log(`[EngagementReplyConsumer] Auto-reply posted successfully for comment ${data.parentCommentId}`)
    }
    catch (error: any) {
      const errorMsg = error?.message || String(error)
      this.logger.error(`[EngagementReplyConsumer] Failed to auto-reply to comment ${data.parentCommentId}: ${errorMsg}`, error?.stack)

      // Lưu log lỗi vào replyCommentRecord để người dùng / admin dễ dàng kiểm tra và debug
      await this.replyCommentRecordRepository.add({
        userId: data.userId,
        accountId: data.accountId,
        type: data.platform as AccountType,
        worksId: data.platformWorkId,
        commentId: data.parentCommentId,
        commentContent: data.commentContent,
        replyContent: `[FAILED] ${errorMsg}`,
      })

      // Tuyệt đối KHÔNG trừ credit người dùng khi có lỗi xảy ra
      throw error
    }
  }
}
