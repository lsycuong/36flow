import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common'
import OpenAI from 'openai'
import { config } from '../../config'
import { OpenaiService } from '../ai/libs/openai/openai.service'
import { ChatService } from '../ai/chat/chat.service'
import {
  GenerateCommentReplyInput,
  GenerateCommentReplyOutput,
} from './comment-reply.dto'

@Injectable()
export class CommentReplyService {
  private readonly logger = new Logger(CommentReplyService.name)

  constructor(
    @Optional() private readonly openaiService?: OpenaiService,
    @Optional() private readonly chatService?: ChatService,
  ) { }

  /**
   * Generates automatic AI replies (Model fetched dynamically from config.ai.models.chat like draft-generation & agent)
   */
  async generateReply(dto: GenerateCommentReplyInput): Promise<GenerateCommentReplyOutput> {
    const toneInstruction = this.getToneInstruction(dto.promptTone, dto.customPrompt)
    const platformInfo = dto.platform ? `Platform: ${dto.platform.toUpperCase()}` : ''
    const contextInfo = dto.postContext ? `\nORIGINAL POST CONTEXT:\n"""\n${dto.postContext.trim()}\n"""\n(Important: Use the post context to know what product, service, or topic is being discussed to answer accurately).` : ''
    const brandInfo = dto.brandContext ? `\nBRAND DNA & IDENTITY GUIDELINES:\n"""\n${dto.brandContext.trim()}\n"""\n(Strictly adopt the brand persona, tone, and adhere to allowed/prohibited words).` : ''
    const ctaInfo = dto.customPrompt?.trim() ? `\nSPECIFIC GOAL / CALL TO ACTION (CTA):\n"""\n${dto.customPrompt.trim()}\n"""\n(Smoothly and naturally weave this goal, link, or instruction into your reply).` : ''

    const systemPrompt = `You are an elite AI Social Media Engagement & Customer Support Specialist.
${platformInfo}${brandInfo}${contextInfo}${ctaInfo}

CORE GUIDELINES:
1. Tone & Style: ${toneInstruction}
2. Language: Reply in the EXACT SAME LANGUAGE as the customer's comment (Vietnamese if Vietnamese).
3. Brevity: Keep the response natural, engaging, and concise (2-3 sentences max). Do NOT wrap your answer in quotation marks.
4. Approachability: Naturally include 1-2 appropriate emojis.
5. Accuracy: If the customer asks about product details, pricing, or advice, reference the post context and brand information. Never give hallucinated or conflicting information.

Customer comment: "${dto.commentContent}"
Generate the reply directly:`

    // Get model and API from config.agent (lines 859-870 in config.yaml)
    const targetModel = dto.model || config.agent?.defaultModel || 'claude-sonnet-4-6'
    let replyText = ''
    let lastError: any = null

    try {
      let agentBaseUrl = config.agent?.baseUrl
      agentBaseUrl = agentBaseUrl.replace(/\/messages\/?$/, '')
      if (!agentBaseUrl.includes('/v1')) {
        agentBaseUrl += '/v1'
      }
      const agentApiKey = config.agent?.apiKey

      const agentClient = new OpenAI({
        baseURL: agentBaseUrl,
        apiKey: agentApiKey,
        timeout: 45000,
      })

      const response = await agentClient.chat.completions.create({
        model: targetModel,
        messages: [{ role: 'user', content: systemPrompt }],
        temperature: 0.7,
        max_tokens: 300,
      })
      replyText = response.choices[0]?.message?.content?.trim() || ''
    } catch (err: any) {
      lastError = err
      this.logger.warn(`[CommentReplyService] Agent OmniRoute API call (${targetModel}) failed: ${err.message}`)
    }

    if (!replyText && this.chatService) {
      try {
        const chatRes = await this.chatService.chatCompletion(
          {
            model: targetModel,
            messages: [{ role: 'user', content: systemPrompt }],
          },
          dto.userId || 'system',
        )
        replyText = typeof chatRes === 'string' ? chatRes : (chatRes as any)?.content || ''
        replyText = replyText.trim()
      } catch (err: any) {
        lastError = err
        this.logger.error(`[CommentReplyService] ChatService completion failed: ${err.message}`)
      }
    }

    // Zero-fallback policy: either generate successfully via AI or throw explicit error
    if (!replyText) {
      const errMsg = lastError?.message || 'AI model returned an empty response'
      this.logger.error(`[CommentReplyService] AI generation failed for comment "${dto.commentContent}": ${errMsg}`)
      throw new HttpException(`Failed to generate AI comment reply: ${errMsg}`, HttpStatus.BAD_GATEWAY)
    }

    // Clean up the reply
    if (replyText.startsWith('"') && replyText.endsWith('"')) {
      replyText = replyText.slice(1, -1).trim()
    }

    return {
      replyText,
      modelUsed: targetModel,
    }
  }

  private getToneInstruction(tone?: string, customPrompt?: string): string {
    if (tone === 'custom' && customPrompt?.trim()) {
      return `Strictly follow this custom prompt script: "${customPrompt.trim()}"`
    }

    switch (tone) {
      case 'professional':
        return 'Reply in a highly professional, formal, concise style that upholds business standards.'
      case 'humorous':
        return 'Reply with a humorous, witty, trendy, cheerful tone that creates a fun, friendly impression.'
      case 'sales':
        return 'Reply with a focus on consulting about the product, addressing questions, and gently encouraging the customer to DM for purchase incentives.'
      case 'concise':
        return 'Reply extremely concisely, directly, and straight to the point.'
      case 'friendly':
      default:
        return 'Reply in a friendly, polite, respectful tone and express warm gratitude.'
    }
  }
}

