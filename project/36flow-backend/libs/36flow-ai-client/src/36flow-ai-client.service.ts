import { Injectable } from '@nestjs/common'
import { AiService } from './clients/ai.service'

@Injectable()
export class AiClientService {
  constructor(
    public readonly ai: AiService,
  ) {}
}
