import { createSdkMcpServer, McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import { Injectable, Logger } from '@nestjs/common'
import { AssetsService } from '@yikart/assets'
import { FileUtil, UserType } from '@yikart/common'
import { AiLogStatus, AssetType, UserRepository } from '@yikart/mongodb'
import axios from 'axios'
import dayjs from 'dayjs'
import { nanoid } from 'nanoid'
import sharp from 'sharp'
import { z } from 'zod'
import { AiAvailabilityService } from '../../ai-availability'
import { ImageService } from '../../ai/image'
import { GrokVideoService, OpenAIVideoService } from '../../ai/video'
import { McpServerName } from '../agent.constants'
import { errorResult, successResult, wrapTool } from './mcp.utils'

const VALID_IMAGE_MODELS = [
  'gpt-image-2',
  'gpt-image-2.5-flare',
  'gpt-image-2.5-sunburst',
  'gemini-3-pro-image-preview',
  'gemini-3.1-flash-image-preview',
]

const VALID_VIDEO_MODELS = [
  'seedance_2.5',
  'seedance_2.0_fast',
  'Veo-3.1',
]

function calculateVideoCreditCost(model: string, resolution: string, durationSeconds: number): number {
  const modelName = (model || '').toLowerCase()
  const res = (resolution || '720p').toLowerCase()
  let ratePerSec = 406 // default seedance_2.5 720p (2,028 credits / 5s)

  if (modelName.includes('veo')) {
    // Veo-3.1 (1,820 * 1.2 = 2,184 VND for 5s)
    ratePerSec = res.includes('1080') ? 650 : 437
  }
  else if (modelName.includes('fast')) {
    // seedance_2.0_fast (1,430 * 1.2 = 1,716 VND for 5s)
    ratePerSec = res.includes('480') ? 230 : 343
  }
  else if (modelName.includes('seedance') || modelName.includes('2.5') || modelName.includes('2-5')) {
    // seedance_2.5 (1,690 * 1.2 = 2,028 VND for 5s)
    if (res.includes('480'))
      ratePerSec = 270
    else if (res.includes('1080'))
      ratePerSec = 650
    else ratePerSec = 406
  }
  return Math.ceil(durationSeconds * ratePerSec)
}

function calculateImageCreditCost(model?: string, imageSize?: string): number {
  const m = (model || 'gpt-image-2').toLowerCase()
  let baseRate = 109 // default for gpt-image-2 (91 * 1.2 = 109.2 -> 109)
  if (m.includes('flare') || m.includes('sunburst')) {
    baseRate = 140 // 117 * 1.2 = 140.4 -> 140
  }
  else if (m.includes('gemini-3-pro') || m.includes('3-pro')) {
    baseRate = 109 // 91 * 1.2 = 109
  }
  else if (m.includes('gemini-3.1') || m.includes('3.1-flash') || m.includes('flash-image')) {
    baseRate = 78 // 65 * 1.2 = 78
  }
  else if (m.includes('gpt-image-2')) {
    baseRate = 109
  }

  if (imageSize === '4K')
    return baseRate * 4
  if (imageSize === '2K')
    return baseRate * 2
  return baseRate
}

const generateMediaSchema = z.object({
  prompt: z.string(),
  imageUrls: z.array(z.string()).optional(),
  imageSize: z.enum(['1K', '2K', '4K']).optional(),
  aspectRatio: z.enum(['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9']).optional(),
  model: z.string().optional().default('gpt-image-2'),
})

const generateVideoSchema = z.object({
  prompt: z.string(),
  input_reference: z.string().optional(),
  model: z.enum(['sora-2', 'sora-2-pro']).default('sora-2'),
  seconds: z.enum(['8', '10', '25']).optional(),
  size: z.enum(['720x1280', '1280x720', '1024x1792', '1792x1024']).optional(),
})

const getMediaStatusSchema = z.object({
  taskId: z.string(),
})

const createSoraCharacterSchema = z.object({
  prompt: z.string(),
  videoUrl: z.string().optional(),
  taskId: z.string().optional(),
  timestamps: z.string().regex(/^\d+,\d+$/),
})

const getSoraCharacterSchema = z.object({
  characterId: z.string(),
})

const generateVideoWithGrokSchema = z.object({
  prompt: z.string().describe('Video description prompt'),
  model: z.string().default('seedance_2.5').describe('Video generation model name (seedance_2.5, seedance_2.0_fast, Veo-3.1)'),
  aspectRatio: z.enum(['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9']).default('9:16').describe('Video aspect ratio'),
  resolution: z.enum(['480p', '576p', '720p', '768p', '1080p', '4k']).default('720p').describe('Video resolution'),
  duration: z.number().int().min(1).max(30).optional().describe('Video duration in seconds'),
  imageUrl: z.string().optional().describe('Reference image URL for image-to-video generation'),
})

const getGrokVideoStatusSchema = z.object({
  taskId: z.string().describe('Task ID returned from generateVideoWithGrok'),
})

const convertImageSchema = z.object({
  imageUrl: z.string().describe('Source image URL to convert'),
  format: z.enum(['jpg', 'jpeg', 'webp', 'png']).default('jpg').describe('Target image format. Set "jpg" for TikTok photo mode.'),
  quality: z.number().int().min(1).max(100).optional().default(90).describe('Image quality (1-100, default: 90)'),
  width: z.number().int().positive().optional().describe('Target width in pixels for optional resizing'),
  height: z.number().int().positive().optional().describe('Target height in pixels for optional resizing'),
})

export enum MediaToolName {
  GenerateImage = 'generateImage',
  GenerateVideo = 'generateVideo',
  GetVideoStatus = 'getVideoStatus',
  CreateSoraCharacter = 'createSoraCharacter',
  GetSoraCharacter = 'getSoraCharacter',
  GenerateVideoWithGrok = 'generateVideoWithGrok',
  GetGrokVideoStatus = 'getGrokVideoStatus',
  ConvertImage = 'convertImage',
}

@Injectable()
export class MediaMcp {
  private readonly logger = new Logger(MediaMcp.name)

  constructor(
    private readonly openaiVideoService: OpenAIVideoService,
    private readonly imageService: ImageService,
    private readonly assetsService: AssetsService,
    private readonly aiAvailability: AiAvailabilityService,
    private readonly grokVideoService: GrokVideoService,
    private readonly userRepository: UserRepository,
  ) { }

  createGenerateImageTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.GenerateImage,
      `Generate an image using AI Image Models (gpt-image-2, gpt-image-2.5-flare, gpt-image-2.5-sunburst, gemini-3-pro-image-preview, gemini-3.1-flash-image-preview).

Parameters:
- prompt: Text description of the image to generate
- model (optional): "gpt-image-2" (default), "gpt-image-2.5-flare", "gpt-image-2.5-sunburst", "gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview"
- imageSize (optional): "1K", "2K", "4K". Default: "1K"
- aspectRatio (optional): "1:1", "16:9", "9:16", "4:3", "3:4", "5:4", "4:5", "21:9", etc.

Returns the generated image CDN URL and credit deduction info.`,
      generateMediaSchema.shape,
      async ({ prompt, model = 'gpt-image-2', imageSize = '1K' }) => {
        const targetModel = model || 'gpt-image-2'
        if (!VALID_IMAGE_MODELS.includes(targetModel)) {
          return errorResult(
            `Model "${targetModel}" does not exist. Available image models are: ${VALID_IMAGE_MODELS.join(', ')}`,
          )
        }

        const requiredCredits = calculateImageCreditCost(targetModel, imageSize)
        const currentCredits = await this.userRepository.getCredits(userId)

        if (currentCredits < requiredCredits) {
          return errorResult(
            `[INSUFFICIENT_CREDITS] Credit balance insufficient! You currently have ${currentCredits} credits, but generating a ${imageSize} image with ${targetModel} requires ${requiredCredits} credits. Please inform the user to top up credits at http://localhost:3000/vi/pricing to proceed.`,
          )
        }

        this.logger.debug(`[generateImage] Starting image generation via model ${targetModel} for user ${userId} (cost: ${requiredCredits} cr)`)
        const startTime = Date.now()

        let result
        try {
          result = await this.imageService.userGeneration({
            userId,
            userType,
            prompt,
            model: targetModel,
            n: 1,
          })
        }
        catch (err: any) {
          const errMsg = err?.message || String(err)
          this.logger.error(`[generateImage] Upstream generation error: ${errMsg}`)
          if (errMsg.includes('quota is not enough') || errMsg.includes('quota') || err?.status === 403) {
            return errorResult(
              `[UPSTREAM_SERVICE_ERROR] Cổng AI hệ thống (AI upstream gateway) đang bảo trì hoặc hết hạn mức từ nhà cung cấp API. Vui lòng thử lại sau giây lát hoặc liên hệ quản trị viên. (Lưu ý: Đây KHÔNG phải lỗi số dư tài khoản của người dùng).`,
            )
          }
          return errorResult(`Failed to generate image: ${errMsg}`)
        }

        const imagePath = result.list[0]?.url || ''
        const imgUrl = FileUtil.buildUrl(imagePath)
        const duration = Date.now() - startTime
        this.logger.debug(`[generateImage] Image generated in ${duration}ms for user ${userId}: ${imgUrl}`)

        const deductRes = await this.userRepository.deductCredits(userId, requiredCredits)

        return {
          content: [
            {
              type: 'resource_link',
              uri: imgUrl,
              name: `Generated Image`,
            } as const,
            { type: 'text', text: `Image URL: ${imgUrl}\nDeducted: ${requiredCredits} credits. Remaining balance: ${deductRes.remainingCredits} credits.` },
          ],
        }
      },
      this.aiAvailability,
    )
  }

  createGenerateVideoTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.GenerateVideo,
      `Generate a video using OpenAI Sora model. Follow the Sora Prompting Guide for best results.

**IMPORTANT: Use the same language as the user's request for the video prompt.**

**Model Selection**:
- sora-2 (default): 10s 720p video, supports audio/voiceover
- sora-2-pro: 25s 1024p video - use when user requests high quality/HD or long shots

**Sora Prompt Engineering Guidelines**:

1. **Specificity over Abstraction**: Use concrete details instead of vague descriptions.
   - Bad: "a beautiful street" / "美丽的街道"
   - Good: "wet asphalt reflecting neon lights, zebra crossing, steam rising from manholes" / "湿润的沥青反射着霓虹灯光，斑马线清晰可见，井盖冒着蒸汽"

2. **Establish Visual Style First**: Set the visual tone at the beginning.
   - Example: "1970s film grain aesthetic" / "1970年代胶片质感", "cinematic documentary style" / "电影纪录片风格"

3. **Camera Composition**: Specify framing and position.
   - Framing: wide shot (全景), medium close-up (中近景), extreme close-up (特写)
   - Position: eye-level (平视), low angle (低角度), aerial view (鸟瞰)

4. **Depth and Focus**: Describe depth of field.
   - "shallow depth of field with blurred background" / "浅景深，背景虚化"

5. **Lighting and Color**: Be specific about light sources and color palette.
   - "golden hour sunlight casting long shadows" / "黄金时段的阳光投下长长的影子"

6. **Action and Timing**: One camera movement + one subject action per shot.
   - "Camera slowly pans left as the woman walks towards the window" / "镜头缓慢向左平移，女子走向窗边"

7. **Character Consistency**: Include detailed character descriptions for recurring characters.

**Audio/Voiceover Guidelines (口播/旁白)**:
- Sora supports native audio generation with voiceover/narration
- Supports: Chinese (中文), English, Japanese (日本語), etc.
- Describe narration as a separate element at the end of the prompt

**Voiceover Prompt Format**:
[Scene description] + [Camera] + [Atmosphere] + [Action] + [Voiceover content]

**Examples**:
Chinese: "纪录片场景：海浪拍打礁石。全景，稳定镜头。平静氛围。男声旁白：'大自然的力量无处不在'"
English: "Product showcase of smartphone on white surface. Close-up, slow rotation. Minimalist aesthetic. Female voiceover: 'The new design features a seamless display'"

Returns task ID for status tracking.`,
      generateVideoSchema.shape,
      async ({ prompt, input_reference, model, seconds, size }) => {
        const finalSeconds = seconds || (model === 'sora-2-pro' ? '25' : '10')
        const finalSize = size || (model === 'sora-2-pro' ? '1024x1792' : '720x1280')

        const response = await this.openaiVideoService.createVideo({
          userId,
          userType,
          prompt,
          input_reference,
          model,
          seconds: finalSeconds,
          size: finalSize,
        })
        const { id, error, status } = response

        if (status === AiLogStatus.Failed) {
          return errorResult(`Failed to generate video with OpenAI ${model}, Error: ${error || 'Unknown error'}`)
        }

        return successResult(`Video is generating with OpenAI ${model}, task id: ${id}`)
      },
      this.aiAvailability,
    )
  }

  createGetVideoStatusTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.GetVideoStatus,
      'Get video generation task status. Provide taskId. Returns task status, progress percentage, and video URL when completed. Response includes start time, current time, and elapsed time for tracking generation progress.',
      getMediaStatusSchema.shape,
      async ({ taskId }) => {
        const result = await this.openaiVideoService.getVideo(userId, userType, taskId)

        const startTime = result.created_at || 0
        let timeInfo = ''
        if (startTime > 0) {
          const start = dayjs.unix(startTime)
          const current = dayjs()
          const elapsedSeconds = current.diff(start, 'second')
          const elapsedMinutes = current.diff(start, 'minute')
          const remainingSeconds = elapsedSeconds % 60
          timeInfo = `\nStart time: ${start.toISOString()}\nCurrent time: ${current.toISOString()}\nElapsed time: ${elapsedMinutes} minutes ${remainingSeconds} seconds`
        }

        if (result.status === 'completed' && (result.url || result.video_url)) {
          const videoUrl = result.url || result.video_url || ''
          const fullVideoUrl = FileUtil.buildUrl(videoUrl)
          return successResult(`Video is completed, task id: ${taskId} and video url is ${fullVideoUrl}${timeInfo}`)
        }
        if (result.status === 'failed') {
          return errorResult(`Video is failed, task id: ${taskId} and error message is ${result.error?.message || 'Unknown error'}${timeInfo}`)
        }
        return successResult(`Video is ${result.status}, progress: ${result.progress}%, task id: ${taskId}${timeInfo}`)
      },
      this.aiAvailability,
    )
  }

  createSoraCharacterTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.CreateSoraCharacter,
      `Create a reusable character from video for Sora generation.

**Purpose**: Maintain consistent character appearance across multiple video generations. Once created, the same character can be referenced in different videos with identical visual features.

**Creation Methods**:
1. From Video URL: Provide videoUrl parameter
2. From Task ID: Provide taskId parameter (existing Sora task)

**timestamps**: Two numbers separated by comma (e.g., "1,3"), gap must be ≤ 3 seconds

**Processing Time**: Character creation takes approximately 400 seconds (~7 minutes)

**Usage**: After creation, use @{username} in prompts to reference character
Example: "@character1 walks through a garden"`,
      createSoraCharacterSchema.shape,
      async ({ prompt, videoUrl, taskId, timestamps }) => {
        const response = await this.openaiVideoService.createCharacter({
          userId,
          userType,
          prompt,
          videoUrl,
          taskId,
          timestamps,
        })

        if (response.status === 'failed') {
          return errorResult(`Failed to create character, Error: ${response.error?.message || 'Unknown error'}`)
        }

        return successResult(`Character is creating, character id: ${response.id}, use @${response.username} to reference in prompts`)
      },
      this.aiAvailability,
    )
  }

  createGetSoraCharacterTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.GetSoraCharacter,
      'Get Sora character creation status. Provide characterId. Returns character status and username for referencing in prompts.',
      getSoraCharacterSchema.shape,
      async ({ characterId }) => {
        const result = await this.openaiVideoService.getCharacter(userId, userType, characterId)

        if (result.status === 'completed') {
          return successResult(`Character is ready, character id: ${result.id}, username: @${result.username}. Use @${result.username} in video prompts to reference this character.`)
        }
        if (result.status === 'failed') {
          return errorResult(`Character creation failed, character id: ${result.id}, error: ${result.error?.message || 'Unknown error'}`)
        }
        return successResult(`Character is ${result.status}, character id: ${result.id}`)
      },
      this.aiAvailability,
    )
  }

  createGenerateVideoWithGrokTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.GenerateVideoWithGrok,
      `Generate a video using AI Video Models (seedance_2.5, seedance_2.0_fast, Veo-3.1).

**IMPORTANT: Use the same language as the user's request for the video prompt.**

**Supported Models**:
- seedance_2.5: Seedance 2.5 Flagship SOTA (default)
- seedance_2.0_fast: Seedance 2.0 Fast
- Veo-3.1: Veo 3.1 Google Gemini Video

**Parameters**:
- prompt: Detailed video description
- model: "seedance_2.5" | "seedance_2.0_fast" | "Veo-3.1" (default: "seedance_2.5")
- aspectRatio: "1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "21:9" (default: "9:16")
- resolution: "480p", "576p", "720p", "768p", "1080p", "4k" (default: "720p")
- duration: Video duration in seconds (1-30, default: 5)
- imageUrl: Reference image URL for image-to-video generation (optional)

Returns task ID, credit deduction info, and status tracking instructions.`,
      generateVideoWithGrokSchema.shape,
      async ({ prompt, model = 'seedance_2.5', aspectRatio = '9:16', resolution = '720p', duration = 5, imageUrl }) => {
        const targetModel = model || 'seedance_2.5'
        if (!VALID_VIDEO_MODELS.includes(targetModel)) {
          return errorResult(
            `Model "${targetModel}" does not exist. Available video models are: ${VALID_VIDEO_MODELS.join(', ')}`,
          )
        }

        const requiredCredits = calculateVideoCreditCost(targetModel, resolution, duration)
        const currentCredits = await this.userRepository.getCredits(userId)

        if (currentCredits < requiredCredits) {
          return errorResult(
            `[INSUFFICIENT_CREDITS] Credit balance insufficient! You currently have ${currentCredits} credits, but generating a ${duration}s ${resolution} video with ${targetModel} requires ${requiredCredits} credits. Please inform the user to top up credits at http://localhost:3000/vi/pricing to proceed.`,
          )
        }

        let response
        try {
          response = await this.grokVideoService.createVideo({
            userId,
            userType,
            prompt,
            model: targetModel,
            aspectRatio,
            resolution,
            duration,
            image: imageUrl,
          })
        }
        catch (err: any) {
          const errMsg = err?.message || String(err)
          this.logger.error(`[generateVideoWithGrok] Upstream video generation error: ${errMsg}`)
          if (errMsg.includes('quota is not enough') || errMsg.includes('quota') || err?.status === 403) {
            return errorResult(
              `[UPSTREAM_SERVICE_ERROR] Cổng AI hệ thống đang bảo trì hoặc hết hạn mức từ nhà cung cấp API. Vui lòng thử lại sau giây lát hoặc liên hệ quản trị viên. (Lưu ý: Đây KHÔNG phải lỗi số dư tài khoản của người dùng).`,
            )
          }
          return errorResult(`Failed to generate video: ${errMsg}`)
        }

        const deductRes = await this.userRepository.deductCredits(userId, requiredCredits)

        return successResult(
          `Video generation task started with model ${targetModel} (${resolution}, ${duration}s), task id: ${response.id}. Deducted: ${requiredCredits} credits. Remaining balance: ${deductRes.remainingCredits} credits.`,
        )
      },
      this.aiAvailability,
    )
  }

  createGetGrokVideoStatusTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.GetGrokVideoStatus,
      'Get Grok video generation task status. Provide taskId. Returns task status and video URL when completed.',
      getGrokVideoStatusSchema.shape,
      async ({ taskId }) => {
        const result = await this.grokVideoService.getTask(userId, userType, taskId)

        if (result.videoUrl) {
          return successResult(`Video is completed, task id: ${taskId} and video url is ${FileUtil.buildUrl(result.videoUrl)}`)
        }
        if (result.error) {
          return errorResult(`Video failed, task id: ${taskId} and error message is ${result.error}`)
        }
        return successResult(`Video is ${result.status}, task id: ${taskId}`)
      },
      this.aiAvailability,
    )
  }

  createConvertImageTool(userId: string, userType: UserType) {
    return wrapTool(
      this.logger,
      MediaToolName.ConvertImage,
      `Convert an image to a different format (JPG, WebP, PNG) and optionally resize it.

**CRITICAL FOR TIKTOK**: TikTok Photo Mode strictly requires JPG/JPEG or WebP images and rejects PNG.
If you generate or have an image in PNG format, call this tool with format="jpg" before publishing to TikTok.
Returns the converted image CDN URL.`,
      convertImageSchema.shape,
      async ({ imageUrl, format = 'jpg', quality = 90, width, height }) => {
        try {
          this.logger.debug(`[convertImage] Converting ${imageUrl} to format ${format}`)
          const response = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            timeout: 30000,
          })
          const inputBuffer = Buffer.from(response.data)
          let transform = sharp(inputBuffer)

          if (width || height) {
            transform = transform.resize({
              width,
              height,
              fit: 'inside',
              withoutEnlargement: true,
            })
          }

          const targetFmt = format.toLowerCase() === 'jpeg' ? 'jpg' : format.toLowerCase()
          let outputBuffer: Buffer
          let mimeType: string
          let ext: string

          if (targetFmt === 'jpg') {
            outputBuffer = await transform.jpeg({ quality }).toBuffer()
            mimeType = 'image/jpeg'
            ext = 'jpg'
          }
          else if (targetFmt === 'webp') {
            outputBuffer = await transform.webp({ quality }).toBuffer()
            mimeType = 'image/webp'
            ext = 'webp'
          }
          else {
            outputBuffer = await transform.png({ quality }).toBuffer()
            mimeType = 'image/png'
            ext = 'png'
          }

          const filename = `${nanoid()}.${ext}`
          const uploadRes = await this.assetsService.uploadFromBuffer(
            userId,
            outputBuffer,
            {
              type: AssetType.AiImage,
              mimeType,
              filename,
            },
            'converted-images',
          )

          const convertedUrl = FileUtil.buildUrl(uploadRes.asset?.path || uploadRes.url)
          return successResult(
            `Image successfully converted to ${ext.toUpperCase()}.\nConverted Image URL: ${convertedUrl}`,
          )
        }
        catch (err: any) {
          this.logger.error(`[convertImage] Error converting image: ${err.message}`)
          return errorResult(`Failed to convert image: ${err.message}`)
        }
      },
      this.aiAvailability,
    )
  }

  createServer(userId: string, userType: UserType): McpSdkServerConfigWithInstance {
    return createSdkMcpServer({
      name: McpServerName.MediaGeneration,
      version: '1.0.0',
      tools: [
        this.createGenerateImageTool(userId, userType),
        this.createConvertImageTool(userId, userType),
        // this.createGenerateVideoTool(userId, userType),
        // this.createGetVideoStatusTool(userId, userType),
        // this.createSoraCharacterTool(userId, userType),
        // this.createGetSoraCharacterTool(userId, userType),
        this.createGenerateVideoWithGrokTool(userId, userType),
        this.createGetGrokVideoStatusTool(userId, userType),
      ],
    })
  }

  async generateVideoDirect(params: {
    userId: string
    userType: UserType
    prompt: string
    model?: string
    aspectRatio?: string
    resolution?: string
    durationSeconds?: number
    timeoutMs?: number
  }): Promise<{ url: string, type: string }> {
    const targetModel = params.model && VALID_VIDEO_MODELS.includes(params.model) ? params.model : 'Veo-3.1'
    const resolution = ['480p', '720p', '1080p'].includes(params.resolution || '') ? params.resolution! : '720p'
    const requestedDuration = Math.min(Math.max(Math.round(params.durationSeconds || 5), 4), 10)
    const allowedDurations = targetModel === 'Veo-3.1' ? [4, 6, 8] : [4, 5, 6, 7, 8, 9, 10]
    const duration = allowedDurations.reduce((best, d) => Math.abs(d - requestedDuration) < Math.abs(best - requestedDuration) ? d : best)
    const aspectRatio = params.aspectRatio || '9:16'

    const requiredCredits = calculateVideoCreditCost(targetModel, resolution, duration)
    const currentCredits = await this.userRepository.getCredits(params.userId)
    if (currentCredits < requiredCredits) {
      throw new Error(`Insufficient credits: ${currentCredits} available, ${requiredCredits} required for ${duration}s ${resolution} video with ${targetModel}`)
    }

    this.logger.log(`[generateVideoDirect] Starting video generation for user ${params.userId} with ${targetModel} (${resolution}, ${duration}s, ${aspectRatio})`)

    const created = await this.createVideoWithRetry({
      userId: params.userId,
      userType: params.userType,
      prompt: params.prompt,
      model: targetModel,
      aspectRatio,
      resolution,
      duration,
    })

    await this.userRepository.deductCredits(params.userId, requiredCredits)

    const timeoutMs = params.timeoutMs ?? 20 * 60 * 1000
    const deadline = Date.now() + timeoutMs
    let lastStatus = 'pending'

    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 10000))
      const task = await this.grokVideoService.getTask(params.userId, params.userType, created.id)

      if (task.videoUrl) {
        const videoUrl = FileUtil.buildUrl(task.videoUrl)
        this.logger.log(`[generateVideoDirect] Success! URL: ${videoUrl} (task ${created.id})`)
        return { url: videoUrl, type: 'VIDEO' }
      }
      if (task.error) {
        throw new Error(`Video generation failed: ${task.error || 'unknown error'}`)
      }
      lastStatus = String(task.status)
    }

    throw new Error(`Video generation timed out after ${Math.round(timeoutMs / 1000)}s (task ${created.id}, last status: ${lastStatus})`)
  }

  private async createVideoWithRetry(
    request: Parameters<GrokVideoService['createVideo']>[0],
    attempts = 3,
  ) {
    let lastError: any
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await this.grokVideoService.createVideo(request)
      }
      catch (err: any) {
        lastError = err
        const status = Number(err?.status || err?.response?.status || 0)
        const retryable = status === 0 || [429, 500, 502, 503, 504].includes(status)
        if (!retryable || attempt === attempts)
          break
        const retryAfter = Number(err?.response?.headers?.['retry-after']) || 0
        const waitMs = Math.min(Math.max(retryAfter * 1000, 15000), 65000)
        this.logger.warn(`[generateVideoDirect] createVideo attempt ${attempt}/${attempts} failed (status ${status}): ${err.message}. Retrying in ${Math.round(waitMs / 1000)}s`)
        await new Promise(resolve => setTimeout(resolve, waitMs))
      }
    }
    throw lastError
  }

  async generateImageDirect(params: {
    userId: string
    userType: UserType
    prompt: string
    model?: string
    aspectRatio?: string
    imageSize?: string
  }): Promise<{ url: string, type: string } | null> {
    try {
      const targetModel = params.model && VALID_IMAGE_MODELS.includes(params.model) ? params.model : 'gpt-image-2'
      this.logger.log(`[generateImageDirect] Generating image for user ${params.userId} with model ${targetModel}...`)
      const result = await this.imageService.userGeneration({
        userId: params.userId,
        userType: params.userType,
        prompt: params.prompt,
        model: targetModel,
        n: 1,
      })
      const imagePath = result?.list?.[0]?.url || ''
      if (imagePath) {
        const imgUrl = FileUtil.buildUrl(imagePath)
        this.logger.log(`[generateImageDirect] Success! URL: ${imgUrl}`)
        return { url: imgUrl, type: 'IMAGE' }
      }
    }
    catch (err: any) {
      this.logger.error(`[generateImageDirect] Failed to generate image: ${err.message}`)
    }
    return null
  }
}
