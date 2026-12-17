import { Module } from '@nestjs/common'
import { OpenaiModule } from '../ai/libs/openai/openai.module'
import { ChatModule } from '../ai/chat/chat.module'
import { CommentReplyController } from './comment-reply.controller'
import { CommentReplyService } from './comment-reply.service'

@Module({
  imports: [OpenaiModule, ChatModule],
  controllers: [CommentReplyController],
  providers: [CommentReplyService],
  exports: [CommentReplyService],
})
export class CommentReplyModule {}
