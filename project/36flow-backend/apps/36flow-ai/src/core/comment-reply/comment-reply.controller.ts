import { Body, Controller, Post } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { Public } from '@yikart/36flow-auth'
import { ApiDoc } from '@yikart/common'
import { CommentReplyService } from './comment-reply.service'
import {
  GenerateCommentReplyInput,
  GenerateCommentReplyOutput,
} from './comment-reply.dto'

@ApiTags('CommentReply')
@Controller({ path: '/ai/comment-reply', version: '2' })
export class CommentReplyController {
  constructor(private readonly commentReplyService: CommentReplyService) {}

  @Public()
  @ApiDoc({
    summary: 'Sinh phản hồi AI cho comment',
    description: 'Tự động tạo câu trả lời comment ngắn gọn cá nhân hóa dựa theo Tone giọng và nền tảng',
  })
  @Post('/generate')
  async generateReply(@Body() body: GenerateCommentReplyInput): Promise<GenerateCommentReplyOutput> {
    return this.commentReplyService.generateReply(body)
  }
}

