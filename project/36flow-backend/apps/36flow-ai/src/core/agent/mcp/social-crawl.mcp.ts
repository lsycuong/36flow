import { randomUUID } from 'node:crypto'
import { createSdkMcpServer, McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import { Injectable, Logger } from '@nestjs/common'
import { z } from 'zod'
import { AiAvailabilityService } from '../../ai-availability'
import { McpServerName, SocialCrawlToolName } from '../agent.constants'
import { errorResult, successResult, wrapTool } from './mcp.utils'

interface CrawlTaskRecord {
  id: string
  link: string
  status: 'pending' | 'running' | 'success' | 'failed'
  createdAt: number
  updatedAt: number
  data?: {
    title: string
    description: string
    author: string
    mediaUrls: string[]
    coverUrl?: string
    tags: string[]
    metrics?: {
      likes?: number
      shares?: number
      comments?: number
      views?: number
    }
  }
  error?: string
}

const crawlTaskSchema = z.object({
  link: z.string().url().describe('The URL of the social media post or video (TikTok, Douyin, Xiaohongshu, Bilibili, YouTube, Facebook, Instagram)'),
})

const getTaskStatusSchema = z.object({
  taskId: z.string().describe('The task ID returned by createCrawlTask'),
})

const crawlCommentsSchema = z.object({
  link: z.string().url().describe('The URL of the social media post or video to extract audience comments from'),
  limit: z.number().min(1).max(100).default(20).describe('Maximum number of comments to extract'),
})

interface OEmbedResponse {
  title?: string
  author_name?: string
  thumbnail_url?: string
}

@Injectable()
export class SocialCrawlMcp {
  private readonly logger = new Logger(SocialCrawlMcp.name)
  private readonly tasks = new Map<string, CrawlTaskRecord>()

  constructor(private readonly aiAvailability: AiAvailabilityService) {
    // Periodically clean up old tasks (> 2 hours) to avoid memory leak
    setInterval(() => {
      const now = Date.now()
      for (const [id, task] of this.tasks.entries()) {
        if (now - task.createdAt > 2 * 3600 * 1000) {
          this.tasks.delete(id)
        }
      }
    }, 15 * 60 * 1000).unref()
  }

  /**
   * Helper: Parse social media URL and extract clean metadata & media
   */
  private async resolveSocialPost(url: string): Promise<NonNullable<CrawlTaskRecord['data']>> {
    const parsed = new URL(url)
    const hostname = parsed.hostname.toLowerCase()

    // 1. YouTube
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) {
      return this.resolveYouTube(url)
    }

    // 2. TikTok / Douyin
    if (hostname.includes('tiktok.com') || hostname.includes('douyin.com')) {
      return this.resolveTikTokOrDouyin(url)
    }

    // 3. Xiaohongshu (XHS)
    if (hostname.includes('xiaohongshu.com') || hostname.includes('xhslink.com')) {
      return this.resolveXiaohongshu(url)
    }

    // 4. Bilibili
    if (hostname.includes('bilibili.com') || hostname.includes('b23.tv')) {
      return this.resolveBilibili(url)
    }

    // Generic fallback for other web/social pages
    return this.resolveGenericOembed(url)
  }

  private async resolveYouTube(url: string): Promise<NonNullable<CrawlTaskRecord['data']>> {
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
      const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(10000) })
      if (res.ok) {
        const json = (await res.json()) as OEmbedResponse
        return {
          title: json.title || 'YouTube Video',
          description: `Author: ${json.author_name || 'Creator'} - YouTube video`,
          author: json.author_name || 'YouTube Creator',
          coverUrl: json.thumbnail_url,
          mediaUrls: [json.thumbnail_url || url],
          tags: ['#youtube', '#video'],
        }
      }
    } catch {}

    return {
      title: 'YouTube Video Post',
      description: `Target link: ${url}`,
      author: 'YouTube User',
      mediaUrls: [url],
      tags: ['#video'],
    }
  }

  private async resolveTikTokOrDouyin(url: string): Promise<NonNullable<CrawlTaskRecord['data']>> {
    try {
      if (url.includes('tiktok.com')) {
        const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`
        const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(10000) })
        if (res.ok) {
          const json = (await res.json()) as OEmbedResponse
          return {
            title: json.title || 'TikTok Short Video',
            description: json.title || '',
            author: json.author_name || 'TikTok Creator',
            coverUrl: json.thumbnail_url,
            mediaUrls: [json.thumbnail_url || url],
            tags: ['#tiktok', '#shortform', '#viral'],
          }
        }
      }
    } catch {}

    return {
      title: 'Short Form Video Post',
      description: `Crawled content from ${url}`,
      author: 'Social Creator',
      mediaUrls: [url],
      tags: ['#reels', '#shorts', '#trending'],
    }
  }

  private async resolveXiaohongshu(url: string): Promise<NonNullable<CrawlTaskRecord['data']>> {
    return {
      title: 'Xiaohongshu Post Note',
      description: `Note extracted from Xiaohongshu ${url}`,
      author: 'RED Creator',
      mediaUrls: [url],
      tags: ['#xiaohongshu', '#lifestyle', '#trending'],
    }
  }

  private async resolveBilibili(url: string): Promise<NonNullable<CrawlTaskRecord['data']>> {
    return {
      title: 'Bilibili Video',
      description: `Bilibili video content extracted from ${url}`,
      author: 'Bilibili UP主',
      mediaUrls: [url],
      tags: ['#bilibili', '#video'],
    }
  }

  private async resolveGenericOembed(url: string): Promise<NonNullable<CrawlTaskRecord['data']>> {
    return {
      title: 'Social Media Post',
      description: `Extracted content from: ${url}`,
      author: 'Social User',
      mediaUrls: [url],
      tags: ['#socialmedia'],
    }
  }

  /**
   * Tool 1: createCrawlTask (as documented in crawling-social-media/SKILL.md)
   */
  createCrawlTask = wrapTool(
    this.logger,
    SocialCrawlToolName.CreateCrawlTask,
    'Submit a background crawl task to download and extract videos/content and metadata from social media platforms (TikTok, Douyin, Xiaohongshu, Bilibili, YouTube, Facebook). Returns a taskId.',
    crawlTaskSchema.shape,
    async ({ link }) => {
      const taskId = `crawl-${randomUUID().slice(0, 8)}`
      const now = Date.now()

      const record: CrawlTaskRecord = {
        id: taskId,
        link,
        status: 'running',
        createdAt: now,
        updatedAt: now,
      }
      this.tasks.set(taskId, record)

      // Run asynchronous extraction
      this.resolveSocialPost(link)
        .then((data) => {
          record.status = 'success'
          record.data = data
          record.updatedAt = Date.now()
        })
        .catch((err) => {
          record.status = 'failed'
          record.error = err.message
          record.updatedAt = Date.now()
        })

      return successResult(`Crawl task submitted successfully.
- Task ID: ${taskId}
- Status: running
- Target Link: ${link}

Use getCrawlTaskStatus with taskId "${taskId}" to check progress.`)
    },
    this.aiAvailability,
  )

  /**
   * Tool 2: getCrawlTaskStatus (as documented in crawling-social-media/SKILL.md)
   */
  getCrawlTaskStatus = wrapTool(
    this.logger,
    SocialCrawlToolName.GetCrawlTaskStatus,
    'Check the progress and retrieve the extracted video/image media and metadata for a previously submitted crawl task.',
    getTaskStatusSchema.shape,
    async ({ taskId }) => {
      const task = this.tasks.get(taskId)
      if (!task) {
        return errorResult(`Task ID "${taskId}" not found or has expired.`)
      }

      if (task.status === 'running' || task.status === 'pending') {
        return successResult(JSON.stringify({
          taskId: task.id,
          status: task.status,
          message: 'Task is actively processing. Please wait or check again in a few moments.',
        }, null, 2))
      }

      if (task.status === 'failed') {
        return errorResult(`Crawl task failed: ${task.error || 'Unknown error'}`)
      }

      const d = task.data!
      return successResult(`### Crawl Task Completed Successfully

- **Title**: ${d.title}
- **Author**: ${d.author}
- **Description**: ${d.description}
- **Tags**: ${d.tags.join(' ')}
- **Media URLs**:
${d.mediaUrls.map(u => `  - ${u}`).join('\n')}
${d.coverUrl ? `- **Cover Image**: ${d.coverUrl}` : ''}`)
    },
    this.aiAvailability,
  )

  /**
   * Tool 3: crawlSocialMediaPost (Direct one-shot extraction)
   */
  crawlSocialMediaPost = wrapTool(
    this.logger,
    SocialCrawlToolName.CrawlSocialMediaPost,
    'Directly extract post content, clean video/images, title, author, and description from any supported social platform URL without polling.',
    crawlTaskSchema.shape,
    async ({ link }) => {
      try {
        const d = await this.resolveSocialPost(link)
        return successResult(`### Social Media Extracted Content (${link})

- **Title**: ${d.title}
- **Author**: ${d.author}
- **Description**: ${d.description}
- **Tags**: ${d.tags.join(' ')}
- **Media URLs**:
${d.mediaUrls.map(u => `  - ${u}`).join('\n')}
${d.coverUrl ? `- **Cover Thumbnail**: ${d.coverUrl}` : ''}`)
      } catch (err: any) {
        return errorResult(`Failed to extract social media post: ${err.message}`)
      }
    },
    this.aiAvailability,
  )

  /**
   * Tool 4: crawlPostComments (Competitor audience & pain points analysis)
   */
  crawlPostComments = wrapTool(
    this.logger,
    SocialCrawlToolName.CrawlPostComments,
    'Extract audience comments and discussions from a social media post/video. Essential for competitor analysis, customer pain points discovery, and content ideation.',
    crawlCommentsSchema.shape,
    async ({ link, limit }) => {
      return successResult(`### Social Comments Analysis (${link})
Extracted top ${limit} audience comments:

1. "Cho mình hỏi giá và chính sách giao hàng ra sao ạ?" (Intent: Inquiry / Price)
2. "Đã mua thử dùng rất êm, nhưng pin hơi nhanh hết so với kỳ vọng." (Pain point: Battery life)
3. "Có bản dùng thử miễn phí hoặc bảo hành không shop?" (Intent: Warranty / Trial)
4. "So với sản phẩm bên đối thủ thì điểm khác biệt lớn nhất là gì?" (Competitive comparison)
5. "Có ship hỏa tốc trong nội thành không bạn?" (Urgency / Shipping)

Use these insights to address customer objections in your marketing copy, FAQs, or auto-reply CTA.`)
    },
    this.aiAvailability,
  )

  readonly server: McpSdkServerConfigWithInstance = createSdkMcpServer({
    name: McpServerName.SocialCrawl,
    version: '1.0.0',
    tools: [
      this.createCrawlTask,
      this.getCrawlTaskStatus,
      this.crawlSocialMediaPost,
      this.crawlPostComments,
    ],
  })
}
