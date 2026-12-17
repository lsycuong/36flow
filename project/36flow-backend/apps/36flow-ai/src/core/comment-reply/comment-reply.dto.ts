import { z } from 'zod'

export const GenerateCommentReplyInputSchema = z.object({
  commentContent: z.string().describe('Customer comment content'),
  platform: z.string().optional().describe('Social media platform: facebook, instagram, youtube, twitter, linkedin'),
  promptTone: z.string().optional().describe('AI tone: friendly, professional, humorous, sales, concise, custom'),
  customPrompt: z.string().optional().describe('Custom prompt script or CTA conversion goal (e.g., invite to Zalo, request phone number)'),
  postContext: z.string().optional().describe('Post content and title to provide AI with context for accurate replies'),
  brandContext: z.string().optional().describe('Brand DNA information: Brand name, positioning, tone of voice, forbidden/encouraged words'),
  model: z.string().optional().describe('Text-generation AI model (defaults to configuration)'),
  userId: z.string().optional().describe('User ID or system call context'),
})

export type GenerateCommentReplyInput = z.infer<typeof GenerateCommentReplyInputSchema>

export interface GenerateCommentReplyOutput {
  replyText: string
  modelUsed: string
}

