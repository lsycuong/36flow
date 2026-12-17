import { Injectable, Logger } from '@nestjs/common'
import { Observable } from 'rxjs'
import OpenAI from 'openai'
import { config } from '../../config'
import fetch from 'node-fetch'


export interface PlanCampaignAiInput {
  name?: string
  websiteUrl?: string
  productDetails?: string
  objective?: 'ENGAGEMENT' | 'BRANDING' | 'HYBRID' | string
  durationDays?: number
  startDate?: string
  startTime?: string
  postFrequency?: string
  postsPerDay?: number
  nurtureMode?: boolean
  accountTypes?: string[]
  brand?: {
    id?: string
    name?: string
    tagline?: string
    logo?: string
    logoUrl?: string
    industry?: string
    website?: string
    websiteUrl?: string
    description?: string
    tone?: string
    toneOfVoice?: string
    copyStyle?: string
    hashtags?: string[]
    targetAudience?: string
    colors?: string[]
    allowedWords?: string[]
    prohibitedWords?: string[]
    brandDna?: {
      vision?: string
      mission?: string
      values?: string[]
      positioning?: string
      personality?: string
    }
    visualIdentity?: {
      colorPalette?: string[]
      typography?: string
    }
  }
  pages?: string[]
  crawlUrls?: string[]
  plannerModel?: string
  useBrand?: boolean
  language?: string
  enableAgentReach?: boolean
  agentReachSources?: string[]
  researchQuery?: string
  mediaTypeFilter?: string
}

export interface MediaCreditParams {
  assetType?: 'SINGLE_IMAGE' | 'MULTI_IMAGE' | 'VIDEO' | string
  mediaModel?: string
  aspectRatio?: string
  resolution?: string
  durationSeconds?: number
  draftQuantity?: number
  imageCount?: number
  videoCount?: number
}

export const VND_PER_CREDIT = 1

export function calculateMediaCredits(params: MediaCreditParams): number {
  const assetType = params.assetType || 'SINGLE_IMAGE'
  const draftQty = Math.max(1, Math.min(10, params.draftQuantity ?? 1))

  if (assetType === 'VIDEO') {
    const videoCount = Math.max(1, params.videoCount ?? 1)
    const duration = Math.max(1, params.durationSeconds ?? 5)
    const model = (params.mediaModel || 'seedance_2.5').toLowerCase()
    const resolution = (params.resolution || '720p').toLowerCase()

    let ratePerSec = 406 // default seedance_2.5 720p (2,028 credits / 5s)

    if (model.includes('veo')) {
      // Veo-3.1 (1,820 * 1.2 = 2,184 credits / 5s)
      ratePerSec = resolution.includes('1080') ? 650 : 437
    } else if (model.includes('fast')) {
      // seedance_2.0_fast (1,430 * 1.2 = 1,716 credits / 5s)
      ratePerSec = resolution.includes('480') ? 230 : 343
    } else if (model.includes('seedance') || model.includes('2.5') || model.includes('2-5')) {
      // seedance_2.5 (1,690 * 1.2 = 2,028 credits / 5s)
      if (resolution.includes('480')) ratePerSec = 270
      else if (resolution.includes('1080')) ratePerSec = 650
      else ratePerSec = 406
    } else {
      if (resolution.includes('480')) ratePerSec = 270
      else if (resolution.includes('1080')) ratePerSec = 650
      else ratePerSec = 406
    }

    const totalCredits = duration * ratePerSec * draftQty * videoCount
    return Math.round(totalCredits)
  } else {
    const imgCount = Math.max(1, params.imageCount ?? (assetType === 'MULTI_IMAGE' ? 3 : 1))
    const resolution = (params.resolution || '1K').toUpperCase()
    const model = (params.mediaModel || 'gpt-image-2').toLowerCase()

    let costPerImage = 109
    if (model.includes('flare') || model.includes('sunburst')) {
      costPerImage = 140
    } else if (model.includes('gemini-3-pro') || model.includes('3-pro')) {
      costPerImage = 109
    } else if (model.includes('gemini-3.1') || model.includes('flash')) {
      costPerImage = 78
    } else if (model.includes('gpt-image-2')) {
      costPerImage = 109
    }

    if (resolution.includes('2K')) costPerImage = Math.round(costPerImage * 1.5)
    else if (resolution.includes('4K')) costPerImage = costPerImage * 2

    const totalCredits = costPerImage * imgCount * draftQty
    return Math.round(totalCredits)
  }
}

export interface DailyMilestoneAi {
  dayNumber: number
  postTime: string
  topic: string
  contentType: string
  assetType: 'SINGLE_IMAGE' | 'MULTI_IMAGE' | 'VIDEO'
  imageCount: number
  videoCount: number
  brief: string
  mediaModel?: string
  aspectRatio?: string
  resolution?: string
  durationSeconds?: number
  draftQuantity?: number
  estimatedCredits?: number
  isTrendReactive?: boolean
  platformOverrides?: Record<string, any>
}

export interface ProposedPageAi {
  name: string
  category: string
}

export interface CampaignPlanResult {
  name: string
  objective: string
  durationDays: number
  dailyMilestones: DailyMilestoneAi[]
  proposedNewPages: ProposedPageAi[]
  ceoReviewNotes: string
  enableAgentReach?: boolean
  agentReachSources?: string[]
  researchQuery?: string
  crawlUrls?: string[]
  websiteUrl?: string
}

import { AgentReachService } from '../agent-reach/agent-reach.service'

@Injectable()
export class CampaignService {
  private readonly logger = new Logger(CampaignService.name)

  constructor(
    private readonly agentReachService: AgentReachService,
  ) { }

  /**
   * Safe JSON Parser helper for LLM responses with robust extraction & fallback
   */
  private parseJson(text: string): any {
    if (!text || typeof text !== 'string') return null
    let cleanText = text.trim()

    // 1. Extract markdown code block if present
    if (cleanText.includes('```json')) {
      cleanText = cleanText.split('```json')[1].split('```')[0].trim()
    } else if (cleanText.includes('```')) {
      cleanText = cleanText.split('```')[1].split('```')[0].trim()
    }

    // 2. Direct parse attempt
    try {
      return JSON.parse(cleanText)
    } catch { }

    // 3. Extract JSON object substring between first '{' and last '}'
    const firstCurly = cleanText.indexOf('{')
    const lastCurly = cleanText.lastIndexOf('}')
    if (firstCurly !== -1 && lastCurly > firstCurly) {
      const extracted = cleanText.substring(firstCurly, lastCurly + 1).trim()
      try {
        return JSON.parse(extracted)
      } catch {
        // Sanitization attempt for unescaped newlines or trailing commas
        try {
          const sanitized = extracted
            .replace(/,\s*([\}\]])/g, '$1')
            .replace(/[\r\n]+/g, ' ')
          return JSON.parse(sanitized)
        } catch { }
      }
    }

    // 4. Extract JSON array substring between first '[' and last ']'
    const firstSquare = cleanText.indexOf('[')
    const lastSquare = cleanText.lastIndexOf(']')
    if (firstSquare !== -1 && lastSquare > firstSquare) {
      const extractedArr = cleanText.substring(firstSquare, lastSquare + 1).trim()
      try {
        const arr = JSON.parse(extractedArr)
        if (Array.isArray(arr)) {
          return { dailyMilestones: arr }
        }
      } catch { }
    }

    return null
  }

  /**
   * Adjusts Day 1 milestone post times so none occur in the past relative to startTime.
   * Re-distributes Day 1 posts evenly between startTime and 23:00.
   */
  private adjustDay1Times(milestones: any[], startTime?: string): any[] {
    if (!startTime || !Array.isArray(milestones) || milestones.length === 0) {
      return milestones
    }

    const [startH, startM] = startTime.split(':').map(Number)
    if (isNaN(startH)) return milestones
    const startMins = startH * 60 + (isNaN(startM) ? 0 : startM)

    // Check Day 1 items
    const day1Items = milestones.filter(m => Number(m.dayNumber) === 1)
    if (day1Items.length === 0) return milestones

    const hasPast = day1Items.some(m => {
      if (!m.postTime) return true
      const [h, min] = m.postTime.split(':').map(Number)
      if (isNaN(h)) return true
      return h * 60 + (min || 0) <= startMins
    })

    if (!hasPast) return milestones

    // Re-distribute Day 1 postTimes evenly between Math.min(startMins + 15, 23 * 60 - 30) and 23:00 (1380 mins)
    const n = day1Items.length
    const minStart = Math.min(startMins + 15, 22 * 60 + 30)
    const endMins = Math.max(minStart + 30, 23 * 60)
    const interval = n > 1 ? (endMins - minStart) / (n - 1) : 0

    let idx = 0
    return milestones.map(m => {
      if (Number(m.dayNumber) !== 1) return m
      const targetMins = n === 1 ? Math.min(minStart + 30, 23 * 60) : Math.round(minStart + idx * interval)
      idx++
      const h = Math.floor(targetMins / 60) % 24
      const mins = targetMins % 60
      const formatted = `${String(h).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
      return {
        ...m,
        postTime: formatted,
      }
    })
  }

  /**
   * Scrapes website content (title, description, main text, headings) with abort timeout fallback.
   */
  private async scrapeWebContext(
    websiteUrl: string,
    crawlUrls: string[] = [],
  ): Promise<{ context: string; title: string; desc: string; headings: string[] }> {
    const rawUrls = [websiteUrl, ...crawlUrls].filter(u => u && typeof u === 'string' && u.trim().length > 0)
    // Deduplicate URLs
    const seen = new Set<string>()
    const urlsToScrape: string[] = []
    for (const u of rawUrls) {
      const trimmed = u.trim()
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
      if (!seen.has(normalized)) {
        seen.add(normalized)
        urlsToScrape.push(normalized)
      }
    }

    if (urlsToScrape.length === 0) {
      return { context: '', title: '', desc: '', headings: [] }
    }

    const scrapedBlocks: string[] = []
    let mainTitle = ''
    let mainDesc = ''
    const headings: string[] = []

    // Parallel fetch with Promise.allSettled, max 5 URLs, 5s timeout each
    const results = await Promise.allSettled(
      urlsToScrape.slice(0, 5).map(async (url) => {
        this.logger.log(`[scrapeWebContext] Scraping website content from: ${url}`)
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 5000)

        try {
          const res = await fetch(url, {
            signal: controller.signal,
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            },
          })
          if (!res.ok) {
            this.logger.warn(`Web scrape for ${url} returned status ${res.status}`)
            return null
          }
          const html = await res.text()
          const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
          const title = titleMatch ? titleMatch[1].trim() : ''

          const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
            html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i)
          const metaDesc = descMatch ? descMatch[1].trim() : ''

          const headingMatches = html.matchAll(/<h[1-3][^>]*>([^<]+)<\/h[1-3]>/gi)
          const pageHeadings: string[] = []
          for (const m of headingMatches) {
            const hText = m[1].replace(/<[^>]+>/g, '').trim()
            if (hText && hText.length > 3 && hText.length < 100) {
              pageHeadings.push(hText)
            }
          }

          const bodyText = html
            .replace(/<script[\s\S]*?<\/script>/gi, '')
            .replace(/<style[\s\S]*?<\/style>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 1200)

          return { url, title, metaDesc, pageHeadings, bodyText }
        } catch (err: any) {
          this.logger.warn(`Web scrape warning for ${url}: ${err.message}`)
          return null
        } finally {
          clearTimeout(timer)
        }
      }),
    )

    for (const r of results) {
      if (r.status === 'fulfilled' && r.value) {
        const { url, title, metaDesc, pageHeadings, bodyText } = r.value
        if (!mainTitle && title) mainTitle = title
        if (!mainDesc && metaDesc) mainDesc = metaDesc
        for (const h of pageHeadings) {
          if (headings.length < 15) headings.push(h)
        }
        scrapedBlocks.push(
          `--- WEBSITE CONTENT (${url}) ---\nTitle: ${title}\nDescription: ${metaDesc}\nHeadings: ${pageHeadings.slice(0, 5).join(' | ')}\nSummary: ${bodyText}`,
        )
      }
    }

    return {
      context: scrapedBlocks.join('\n\n'),
      title: mainTitle,
      desc: mainDesc,
      headings,
    }
  }

  /**
   * Determines media constraints and rules based on connected page platforms
   */
  private buildPlatformMediaInstruction(accountTypes: string[] = [], mediaTypeFilter?: string): string {
    const types = accountTypes.map(t => t.toUpperCase())
    const hasTikTok = types.some(t => t.includes('TIKTOK'))
    const hasInstagram = types.some(t => t.includes('INSTAGRAM'))
    const hasYouTube = types.some(t => t.includes('YOUTUBE'))

    const rules: string[] = []

    if (mediaTypeFilter === 'IMAGE_ONLY') {
      rules.push(
        `- USER PREFERENCE: IMAGE ONLY. All milestones MUST produce images. AssetType MUST be "MULTI_IMAGE" or "SINGLE_IMAGE". DO NOT select VIDEO under any circumstances.`,
      )
    } else if (mediaTypeFilter === 'VIDEO_ONLY') {
      rules.push(
        `- USER PREFERENCE: VIDEO ONLY. All milestone assetType MUST be "VIDEO" (videoCount=1, imageCount=0, aspectRatio="9:16"). DO NOT select SINGLE_IMAGE or MULTI_IMAGE.`,
      )
    }

    if (hasTikTok) {
      rules.push(
        `- TIKTOK PLATFORM MANDATE: TikTok supports both Vertical Videos (9:16) and Photo Mode Carousels. CRITICAL REQUIREMENT: For any post containing images destined for TikTok, TikTok API STRICTLY REQUIRES AT LEAST 2 IMAGES (minimum 2 slides, ideally 2-5 slides). Single-image posts are REJECTED by the TikTok platform API. Therefore, whenever assetType is for images, YOU (the AI) MUST set "assetType": "MULTI_IMAGE" and "imageCount": 2 to 6 (NEVER 1). Recommended aspect ratios for TikTok images: "9:16" (optimal full-screen vertical) or "3:4" or "4:5" or "1:1".`,
      )
    }

    if (hasInstagram) {
      rules.push(
        `- INSTAGRAM PLATFORM MANDATE: Optimal formats are Multi-Image Carousels ("assetType": "MULTI_IMAGE", imageCount: 3 to 6, aspectRatio: "4:5" or "1:1") or Reels ("assetType": "VIDEO", videoCount: 1, aspectRatio: "9:16").`,
      )
    }

    if (hasYouTube) {
      rules.push(
        `- YOUTUBE PLATFORM MANDATE: YouTube Shorts require "assetType": "VIDEO", videoCount: 1, aspectRatio: "9:16".`,
      )
    }

    if (types.length > 0) {
      rules.push(
        `- CONNECTED CHANNELS: ${types.join(', ')}. Dynamically adapt each post's assetType, imageCount, and aspectRatio to best suit these channels.`,
      )
    } else {
      rules.push(
        `- General Social Media channels (TikTok, Facebook, Instagram). Intelligently vary formats across MULTI_IMAGE, SINGLE_IMAGE, and VIDEO.`,
      )
    }

    rules.push(
      `- DYNAMIC ASPECT RATIOS (AI-CHOSEN): DO NOT hardcode all images to 1:1! Intelligently choose the optimal "aspectRatio" for each post: "9:16" (vertical mobile/story/TikTok), "4:5" (portrait feed), "1:1" (square carousel/quote), "16:9" (landscape/wide/dashboard), or "3:4" (portrait photo).`,
    )

    return `\n- PLATFORM MEDIA CONSTRAINTS:\n${rules.join('\n')}`
  }

  /**
   * Dynamically resolves language instruction based on user selection
   */
  private resolveLanguageInstruction(language?: string): { code: string; name: string; instruction: string } {
    const langMap: Record<string, string> = {
      vi: 'Tiếng Việt (Vietnamese)',
      en: 'English',
      zh: 'Chinese (中文)',
      'zh-cn': 'Simplified Chinese (简体中文)',
      'zh-tw': 'Traditional Chinese (繁體中文)',
      ja: 'Japanese (日本語)',
      ko: 'Korean (한국어)',
      fr: 'French (Français)',
      de: 'German (Deutsch)',
      es: 'Spanish (Español)',
      th: 'Thai (ไทย)',
      id: 'Indonesian (Bahasa Indonesia)',
      ru: 'Russian (Русский)',
      pt: 'Portuguese (Português)',
      it: 'Italian (Italiano)',
    }

    const code = (language || 'vi').toLowerCase().trim()
    const name = langMap[code] || language || 'Tiếng Việt (Vietnamese)'

    const instruction = `MANDATORY TARGET LANGUAGE: "${name}".
EVERY SINGLE piece of natural language in your output MUST be written 100% fluently in "${name}".
- Campaign title ("name"): MUST be in ${name}.
- Every single milestone title ("topic"): MUST be strictly in ${name}.
- Every single milestone brief ("brief"): MUST be strictly in ${name}.
- Strategic review notes ("ceoReviewNotes"): MUST be strictly in ${name}.
- Proposed pages ("proposedNewPages"): names & categories adapted to ${name}.
Even if the product description, website URL, or domain terms are in English or another language, YOU MUST WRITE ALL TITLES, BRIEFS, AND DESCRIPTIONS FLUENTLY AND EXCLUSIVELY IN "${name}".
DO NOT mix languages. DO NOT default to English or Vietnamese unless "${name}" is requested.`

    return { code, name, instruction }
  }

  /**
   * Generates dynamic, naturally varied post times for fallback cases.
   * Disperses times organically across morning, afternoon, and evening windows.
   */
  private getDynamicFallbackPostTime(dayNumber: number, slotIndex: number, totalSlots: number = 3): string {
    let baseHour = 9
    let baseMin = 15
    if (totalSlots === 1) {
      const hours = [11, 12, 19, 20]
      baseHour = hours[dayNumber % hours.length]
      baseMin = (dayNumber * 17 + 10) % 55
    } else {
      if (slotIndex === 0) {
        // Morning slot: 07:35 - 09:40
        baseHour = 7 + (dayNumber % 3)
        baseMin = (dayNumber * 13 + 15) % 50
      } else if (slotIndex === 1) {
        // Midday / early afternoon slot: 11:45 - 14:25
        baseHour = 11 + (dayNumber % 3) + (dayNumber % 2 === 0 ? 1 : 0)
        baseMin = (dayNumber * 19 + 25) % 55
      } else {
        // Evening slot: 18:35 - 21:40
        baseHour = 18 + (dayNumber % 4)
        baseMin = (dayNumber * 23 + 10) % 50
      }
    }
    return `${String(baseHour).padStart(2, '0')}:${String(baseMin).padStart(2, '0')}`
  }

  /**
   * Generates missing milestones purely using AI — NO static templates or hardcoding.
   */
  private async generateMissingMilestonesWithAi(
    omniClient: OpenAI,
    model: string,
    brandName: string,
    brandFullDescription: string,
    targetLangName: string,
    missingSpecs: Array<{ dayNumber: number; postIndex: number; postTime?: string; existingTopics: string[] }>,
    mediaTypeFilter?: string,
    hasTikTok?: boolean,
  ): Promise<any[]> {
    if (!missingSpecs || missingSpecs.length === 0) return []

    const isImageOnly = mediaTypeFilter === 'IMAGE_ONLY'
    const isVideoOnly = mediaTypeFilter === 'VIDEO_ONLY'

    const slotsDescription = missingSpecs.map(s =>
      `- Day ${s.dayNumber}, Slot ${s.postIndex + 1} (Target window: ${s.postTime || 'optimal slot time'}; Already planned topics for Day ${s.dayNumber}: "${s.existingTopics.join('", "') || 'None'}").`
    ).join('\n')

    const prompt = `You are a Chief Marketing Officer.
Generate UNIQUE, creative, high-converting social media post milestones for "${brandName}".
Product details & features: "${brandFullDescription}".
Target language: ${targetLangName}.

We need YOU (the AI) to generate specific post milestones for these schedule slots:
${slotsDescription}

CRITICAL MANDATES:
1. Every single milestone MUST be 100% unique, addressing distinct value props, challenges, tutorials, or user benefits.
2. ALL "topic" and "brief" strings MUST be written strictly and fluently in ${targetLangName}.
3. ABSOLUTELY FORBIDDEN: Generic templates or titles like "Day X (Post Y)". Use realistic, compelling social media headlines.
4. "postTime": Dynamic time in HH:MM format chosen intelligently by you (e.g. morning 07:30-09:45, midday 11:45-14:30, evening 18:30-21:45). Must vary naturally across days and slots, never repeating identical times.
5. "aspectRatio": Dynamic ratio: "9:16", "4:5", "1:1", "16:9", or "3:4". Choose the best format per post.
6. Output assetType as ${isVideoOnly ? 'VIDEO' : isImageOnly ? (hasTikTok ? 'MULTI_IMAGE' : 'SINGLE_IMAGE or MULTI_IMAGE') : 'SINGLE_IMAGE, MULTI_IMAGE, or VIDEO'}.
7. If post uses images and campaign includes TikTok, "imageCount" MUST be at least 2 ("assetType": "MULTI_IMAGE").
8. Keep each "brief" to 15-25 words.
9. Respond strictly with a raw JSON array:
[
  {
    "dayNumber": 1,
    "postTime": "12:45",
    "topic": "Specific creative title in ${targetLangName}",
    "brief": "Tactical implementation brief in ${targetLangName}",
    "contentType": "SHORT_FORM",
    "assetType": "${hasTikTok ? 'MULTI_IMAGE' : 'SINGLE_IMAGE'}",
    "aspectRatio": "${hasTikTok ? '9:16' : '4:5'}",
    "imageCount": ${hasTikTok ? 2 : 1},
    "videoCount": 0
  }
]`

    try {
      const res = await omniClient.chat.completions.create({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 2048,
      })

      const raw = res.choices?.[0]?.message?.content || ''
      const parsed = this.parseJson(raw)
      const list = Array.isArray(parsed) ? parsed : parsed?.milestones || parsed?.dailyMilestones || []
      if (Array.isArray(list) && list.length > 0) {
        return list
      }
    } catch (err: any) {
      this.logger.warn(`generateMissingMilestonesWithAi failed: ${err.message}`)
    }

    return []
  }

  /**
   * Formats brand metadata into prompt instructions
   */
  private buildBrandInstruction(brand?: PlanCampaignAiInput['brand'] | null): string {
    if (!brand) return ''
    const parts: string[] = []
    if (brand.name) parts.push(`Tên thương hiệu: ${brand.name}`)
    if (brand.tagline) parts.push(`Khẩu hiệu / Slogan: ${brand.tagline}`)
    if (brand.industry) parts.push(`Ngành nghề: ${brand.industry}`)
    if (brand.targetAudience) parts.push(`Khách hàng mục tiêu: ${brand.targetAudience}`)
    const tone = brand.toneOfVoice || brand.tone
    if (tone) parts.push(`Tone giọng / Văn phong: ${tone}`)
    if (brand.copyStyle) parts.push(`Phong cách viết bài (Copywriting Style): ${brand.copyStyle}`)
    if (brand.description) parts.push(`Mô tả / Giá trị cốt lõi: ${brand.description}`)
    if (brand.allowedWords && brand.allowedWords.length > 0) {
      parts.push(`Từ khóa ưu tiên dùng (Allowed Words): ${brand.allowedWords.join(', ')}`)
    }
    if (brand.prohibitedWords && brand.prohibitedWords.length > 0) {
      parts.push(`TỪ CẤM XUẤT HIỆN (Prohibited Words - TUYỆT ĐỐI KHÔNG SỬ DỤNG): ${brand.prohibitedWords.join(', ')}`)
    }
    if (brand.brandDna) {
      const dna = brand.brandDna
      if (dna.positioning) parts.push(`Định vị thương hiệu: ${dna.positioning}`)
      if (dna.personality) parts.push(`Tính cách thương hiệu: ${dna.personality}`)
      if (dna.mission) parts.push(`Sứ mệnh: ${dna.mission}`)
      if (dna.vision) parts.push(`Tầm nhìn: ${dna.vision}`)
      if (dna.values && dna.values.length > 0) parts.push(`Giá trị cốt lõi: ${dna.values.join(', ')}`)
    }
    const colors = brand.visualIdentity?.colorPalette || brand.colors
    if (Array.isArray(colors) && colors.length > 0) {
      parts.push(`Bảng màu nhận diện (Visual Palette): ${colors.join(', ')}`)
    }
    if (brand.visualIdentity?.typography) {
      parts.push(`Typography / Phông chữ: ${brand.visualIdentity.typography}`)
    }
    if (brand.hashtags && brand.hashtags.length > 0) parts.push(`Hashtags: ${brand.hashtags.join(' ')}`)

    if (parts.length === 0) return ''
    return `\n- HỒ SƠ & BỘ QUY CHUẨN THƯƠNG HIỆU (BRAND GUIDELINES):\n${parts.map(p => `  * ${p}`).join('\n')}\n- Mọi chủ đề, brief nội dung và ý tưởng sáng tạo BẮT BUỘC phải tuân thủ nghiêm ngặt văn phong, đối tượng mục tiêu và danh sách từ cấm của thương hiệu trên.`
  }

  /**
   * Helper function to extract a clean, specific brand or product name,
   * avoiding generic words like "Brand", "Product", "Service", "Solution".
   */
  private resolveEffectiveBrandName(
    brand: PlanCampaignAiInput['brand'] | null | undefined,
    websiteUrl: string,
    webTitle: string,
    dtoName: string,
    rawDetails: string,
  ): string {
    const isGeneric = (str?: string) => {
      if (!str || !str.trim()) return true
      const s = str.trim().toLowerCase()
      if (s.length <= 3) return true
      return (
        s === 'thương hiệu' ||
        s === 'brand' ||
        s === 'my brand' ||
        s === 'default brand' ||
        s === 'nhãn hàng' ||
        s === 'sản phẩm/dịch vụ' ||
        s === 'sản phẩm' ||
        s === 'dịch vụ' ||
        s === 'dịch vụ & giải pháp' ||
        s === 'tên chiến dịch' ||
        s === 'marketing campaign' ||
        s.startsWith('thương hiệu') ||
        s.startsWith('my brand') ||
        s.startsWith('chiến dịch')
      )
    }

    // 1. Try dtoName if non-generic and specified by user
    if (dtoName && !/^(nuôi kênh|nurture|campaign|chiến dịch|\d+)$/i.test(dtoName.trim()) && !isGeneric(dtoName)) {
      return dtoName.trim()
    }

    // 2. Try extracting domain name from websiteUrl if available
    if (websiteUrl) {
      try {
        const parsedUrl = new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`)
        let host = parsedUrl.hostname.replace(/^www\./, '')
        if (host) {
          const parts = host.split('.')
          if (parts[0]) {
            const mainName = parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
            if (mainName.length >= 2 && !/^(com|net|org|io|co|vn|app|dev)$/i.test(mainName)) {
              return mainName
            }
          }
        }
      } catch { }
    }

    // 3. Try brand?.name if valid and non-generic
    if (brand?.name && !isGeneric(brand.name)) {
      return brand.name.trim()
    }

    // 4. Try webTitle if non-generic
    if (webTitle && !isGeneric(webTitle)) {
      const cleaned = webTitle.replace(/\|.*/, '').replace(/-.*/, '').trim()
      if (cleaned && cleaned.length <= 50) return cleaned
    }

    // 5. Try first line of rawDetails if non-generic
    if (rawDetails && rawDetails.trim()) {
      const firstLine = rawDetails.split(/[\n,.]/)[0].trim()
      if (firstLine && firstLine.length <= 50) {
        return firstLine
      }
    }

    // If no brand name can be extracted from any user input or scraped content, return empty string
    return ''
  }

  /**
   * Validates if there is sufficient user input or scraped content to generate a meaningful campaign plan.
   */
  private validatePlanningInput(
    dto: PlanCampaignAiInput,
    brandName: string,
    webContext: string,
    webTitle: string,
    webDesc: string,
  ): void {
    const hasWebsite = Boolean(dto.websiteUrl?.trim() || (dto.crawlUrls && dto.crawlUrls.some(u => u?.trim())))
    const hasProductDetails = Boolean(dto.productDetails && dto.productDetails.trim().length > 0)
    const hasBrandProfile = Boolean(dto.brand?.name || dto.brand?.description)
    const hasScrapedContent = Boolean(webContext?.trim() || webTitle?.trim() || webDesc?.trim())
    const hasBrandName = Boolean(brandName && brandName.trim().length > 0)
    const hasName = Boolean(dto.name && dto.name.trim().length > 0)

    // Proceed if ANY input or context is present
    if (hasWebsite || hasProductDetails || hasBrandProfile || hasScrapedContent || hasBrandName || hasName) {
      return
    }

    throw new Error(
      'Không đủ thông tin sản phẩm/dịch vụ hoặc website để lập kế hoạch chiến dịch! Vui lòng nhập mô tả sản phẩm hoặc cung cấp địa chỉ website.'
    )
  }

  /**
   * Builds platform-specific overrides for a milestone based on connected account types.
   */
  private buildMilestonePlatformOverrides(accountTypes: string[] = [], m?: any): Record<string, any> {
    const overrides: Record<string, any> = {}
    const types = accountTypes.map(t => t.toUpperCase())

    for (const t of types) {
      if (t === 'YOUTUBE') {
        overrides['YOUTUBE'] = {
          assetType: 'VIDEO',
          mediaModel: 'seedance_2.5',
          aspectRatio: '9:16',
          resolution: '720p',
          durationSeconds: 5,
          draftQuantity: 1,
        }
      } else if (t === 'TIKTOK') {
        const isVideo = m?.assetType === 'VIDEO'
        if (isVideo) {
          overrides['TIKTOK'] = {
            assetType: 'VIDEO',
            mediaModel: 'seedance_2.5',
            aspectRatio: '9:16',
            resolution: '720p',
            durationSeconds: 5,
            draftQuantity: 1,
            option: { auto_add_music: true },
          }
        } else {
          // Photo Carousel mode for TikTok (minimum 2 images required by TikTok API)
          overrides['TIKTOK'] = {
            assetType: 'MULTI_IMAGE',
            mediaModel: 'gpt-image-2',
            aspectRatio: m?.aspectRatio || '9:16',
            resolution: '1K',
            imageCount: Math.max(2, m?.imageCount || 2),
            draftQuantity: 1,
            option: { auto_add_music: true },
          }
        }
      } else if (t === 'INSTAGRAM') {
        const isVideo = m?.assetType === 'VIDEO'
        if (isVideo) {
          overrides['INSTAGRAM'] = {
            assetType: 'VIDEO',
            mediaModel: 'seedance_2.5',
            aspectRatio: '9:16',
            resolution: '720p',
            durationSeconds: 5,
            draftQuantity: 1,
          }
        } else {
          overrides['INSTAGRAM'] = {
            assetType: 'MULTI_IMAGE',
            mediaModel: 'gpt-image-2',
            aspectRatio: m?.aspectRatio || '4:5',
            resolution: '1K',
            imageCount: Math.max(2, m?.imageCount || 3),
            draftQuantity: 1,
          }
        }
      } else if (t === 'FACEBOOK') {
        const isVideo = m?.assetType === 'VIDEO'
        if (isVideo) {
          overrides['FACEBOOK'] = {
            assetType: 'VIDEO',
            mediaModel: 'seedance_2.5',
            aspectRatio: '9:16',
            resolution: '720p',
            durationSeconds: 5,
            draftQuantity: 1,
          }
        } else {
          overrides['FACEBOOK'] = {
            assetType: m?.assetType || 'MULTI_IMAGE',
            mediaModel: 'gpt-image-2',
            aspectRatio: m?.aspectRatio || '4:5',
            resolution: '1K',
            imageCount: m?.imageCount || 2,
            draftQuantity: 1,
          }
        }
      }
    }

    return overrides
  }

  /**
   * Enriches and normalizes milestones produced by LLMs, ensuring constraints like:
   * - TikTok requires >= 2 images for photo carousels
   * - Diverse aspect ratios are validated and preserved
   * - Post times are validated with organic jittered fallbacks
   * - Credit estimation and platform overrides attached
   */
  private normalizeMilestones(milestones: any[], dto: PlanCampaignAiInput): any[] {
    const hasTikTok = dto.accountTypes?.some((t: string) => t.toUpperCase() === 'TIKTOK')
    return milestones.map((m: any, mIdx: number) => {
      let assetType = m.assetType || 'SINGLE_IMAGE'
      if (dto.mediaTypeFilter === 'IMAGE_ONLY' && assetType === 'VIDEO') {
        assetType = 'SINGLE_IMAGE'
      } else if (dto.mediaTypeFilter === 'VIDEO_ONLY') {
        assetType = 'VIDEO'
      }
      const isVideo = assetType === 'VIDEO'
      let imageCount = Number(m.imageCount)
      if (!Number.isFinite(imageCount) || imageCount < 1) {
        imageCount = assetType === 'MULTI_IMAGE' ? 3 : 1
      }
      if (hasTikTok && !isVideo) {
        if (imageCount < 2) {
          imageCount = 2
        }
        assetType = 'MULTI_IMAGE'
      }
      const finalImageCount = isVideo ? 0 : Math.min(9, imageCount)
      const finalVideoCount = isVideo ? 1 : 0

      let mediaModel = m.mediaModel
      const validAspectRatios = ['1:1', '9:16', '16:9', '4:5', '5:4', '3:4', '4:3', '2:3', '3:2', '21:9']
      let aspectRatio = m.aspectRatio
      if (!aspectRatio || !validAspectRatios.includes(aspectRatio)) {
        if (isVideo) {
          aspectRatio = '9:16'
        } else if (hasTikTok) {
          aspectRatio = '9:16'
        } else {
          aspectRatio = '4:5'
        }
      }
      let resolution = m.resolution
      let durationSeconds = Number(m.durationSeconds) || 5
      let draftQuantity = Number(m.draftQuantity) || 1

      if (isVideo) {
        if (!mediaModel || !['seedance_2.5', 'seedance_2.0_fast', 'Veo-3.1', 'doubao-seedance-2-5', 'doubao-seedance-2-0-260128', 'doubao-seedance-2-0-fast-260128', 'doubao-seedance-2-0-mini', 'grok-imagine-video', 'minimax-h3'].includes(mediaModel)) {
          mediaModel = 'seedance_2.5'
        }
        if (!resolution || !['480p', '576p', '720p', '768p', '1080p', '4k'].includes(resolution.toLowerCase())) {
          resolution = '720p'
        }
      } else {
        if (!mediaModel || !['gpt-image-2', 'gpt-image-2.5-flare', 'gpt-image-2.5-sunburst', 'gemini-3-pro-image-preview', 'gemini-3.1-flash-image-preview'].includes(mediaModel)) {
          mediaModel = 'gpt-image-2'
        }
        if (!resolution || !['1K', '2K', '4K'].includes(resolution.toUpperCase())) {
          resolution = '1K'
        }
      }

      // Check postTime validity
      let postTime = m.postTime
      if (!postTime || !/^\d{1,2}:\d{2}$/.test(postTime)) {
        postTime = this.getDynamicFallbackPostTime(Number(m.dayNumber) || 1, mIdx % 3, 3)
      }

      const platformOverrides = m.platformOverrides || this.buildMilestonePlatformOverrides(dto.accountTypes || [], {
        ...m,
        postTime,
        assetType,
        aspectRatio,
        imageCount: finalImageCount,
      })

      const estimatedCredits = calculateMediaCredits({
        assetType,
        mediaModel,
        aspectRatio,
        resolution,
        durationSeconds,
        draftQuantity,
        imageCount: finalImageCount,
        videoCount: finalVideoCount,
      })

      const isTrendReactive = typeof m.isTrendReactive === 'boolean'
        ? m.isTrendReactive
        : Boolean(dto.enableAgentReach && (m.dayNumber % 3 === 0))

      return {
        ...m,
        postTime,
        isTrendReactive,
        assetType,
        contentType: m.contentType || 'SHORT_FORM',
        imageCount: finalImageCount,
        videoCount: finalVideoCount,
        mediaModel,
        aspectRatio,
        resolution,
        durationSeconds,
        draftQuantity,
        platformOverrides,
        estimatedCredits,
      }
    })
  }

  /**
   * AI Campaign Planner Core (Pure AI Prompt & LLM Execution inside 36flow-ai)
   */
  async planCampaign(dto: PlanCampaignAiInput): Promise<CampaignPlanResult> {
    const durationDays = Math.max(1, Math.min(Number(dto.durationDays) || 15, 15))
    const crawlUrls = Array.isArray(dto.crawlUrls) ? dto.crawlUrls : []
    const websiteUrl = dto.websiteUrl?.trim() || ''
    const { context: webContext, title: webTitle, desc: webDesc } = await this.scrapeWebContext(websiteUrl, crawlUrls)

    const postFrequency = dto.postFrequency || 'AUTO'
    const objective = dto.objective || 'ENGAGEMENT'
    const rawDetails = dto.productDetails?.trim() || ''
    const nurtureMode = dto.nurtureMode ?? false
    const accountTypes = Array.isArray(dto.accountTypes) ? dto.accountTypes : []
    const brand = dto.brand || null

    const brandName = this.resolveEffectiveBrandName(brand, websiteUrl, webTitle, dto.name || '', rawDetails)

    // Enforce strict validation — no default fake plans if input is insufficient
    this.validatePlanningInput(dto, brandName, webContext, webTitle, webDesc)

    const brandFullDescription = [brandName, webTitle, webDesc, rawDetails].filter(Boolean).join(' | ')
    const campaignName = brandName || dto.name?.trim() || 'Marketing Campaign'
    const effectiveName = campaignName
    const rawP = dto.postsPerDay !== undefined ? dto.postsPerDay : 0
    let postsPerDay = 1
    let frequencyInstruction = ''
    if (rawP === 12) {
      postsPerDay = 2
      frequencyInstruction = `CRITICAL POST FREQUENCY MANDATE: Flexible 1 to 2 posts per day. For each campaign day (dayNumber 1 to ${durationDays}), YOU (the AI) strategically generate EITHER 1 OR 2 separate post milestones (varying day by day). Each post MUST have distinct topics, briefs, and dynamic postTimes that vary naturally across days.`
    } else if (rawP === 23) {
      postsPerDay = 3
      frequencyInstruction = `CRITICAL POST FREQUENCY MANDATE: Flexible 2 to 3 posts per day. For each campaign day (dayNumber 1 to ${durationDays}), YOU (the AI) strategically generate EITHER 2 OR 3 separate post milestones (varying day by day). Each post MUST have distinct topics, briefs, and dynamic postTimes that vary naturally across days.`
    } else if (rawP === 0 || (!rawP && !postFrequency)) {
      postsPerDay = 2
      frequencyInstruction = `CRITICAL POST FREQUENCY MANDATE: AI Dynamic arrangement (1 to 3 posts per day). You (the AI) dynamically decide the ideal number of posts per day (between 1 and 3 posts per day) based on the campaign's phase, content depth, and marketing pace. Do not default to just 1 post per day.`
    } else if (rawP > 1) {
      postsPerDay = Math.min(3, rawP)
      frequencyInstruction = `CRITICAL MULTI-POST MANDATE: Each day (dayNumber 1 to ${durationDays}) MUST HAVE EXACTLY ${postsPerDay} SEPARATE POST MILESTONES (Total ${durationDays * postsPerDay} items in dailyMilestones).
      For each day, the ${postsPerDay} posts MUST:
      1. Have DYNAMIC, REALISTIC postTime values intelligently selected by you (the AI) to naturally vary day by day and slot by slot across peak audience windows (e.g. morning slot 07:35-09:40, midday slot 11:45-14:25, evening slot 18:35-21:40 with varying minutes like 08:15, 08:45, 12:20, 13:10, 14:05, 18:40, 19:25, 20:35). STRICTLY FORBIDDEN: repeating the exact same hours and minutes across different days!
      2. Have DISTINCT topics and briefs.
      3. Use VARIED assetType and varied aspectRatio values.`
    } else if (rawP === 1 || postFrequency === '1_POST_PER_DAY' || postFrequency === '1_PER_DAY') {
      postsPerDay = 1
      frequencyInstruction = `Each campaign day has EXACTLY 1 post. YOU (the AI) intelligently decide the optimal postTime (HH:MM format) for each day, varying the time naturally from day to day.`
    } else if (postFrequency === '2_POSTS_PER_DAY' || postFrequency === '2_4_PER_DAY') {
      postsPerDay = 2
      frequencyInstruction = `Each campaign day has EXACTLY 2 posts. YOU (the AI) intelligently decide optimal, naturally varying postTime values (e.g. one morning, one evening) for each day.`
    } else if (postFrequency?.startsWith('CUSTOM:')) {
      postsPerDay = parseInt(postFrequency.split(':')[1]) || 1
      frequencyInstruction = `Each campaign day has EXACTLY ${postsPerDay} posts. YOU (the AI) decide optimal, naturally varying postTime values for each post.`
    } else {
      frequencyInstruction = `YOU (the AI) decide the number of posts per day (1-3 posts per day) and optimal, naturally varying postTime values based on content strategy.`
    }

    let objectiveInstruction = ''
    if (objective === 'ENGAGEMENT') {
      objectiveInstruction = `\n- CAMPAIGN OBJECTIVE: ENGAGEMENT (Tăng tương tác tự nhiên & Kéo Fan).
  Strategy & Balance:
  * 70% - 80% of topics MUST be broad domain value/insights, industry challenges, educational tips, debate polls, pain point discussions, and niche news extracted from the website content & product details. These posts SHOULD NOT force the brand name "${brandName}" into every title or do direct sales promotion. Focus on creating high-engagement content for practitioners/target audience in this domain.
  * 20% - 30% of topics can subtly feature "${brandName}" as a case study, tool reference, or practical example.
  * FORBIDDEN: Making 100% of posts sound like direct promotional ads for "${brandName}".`
    } else if (objective === 'BRANDING') {
      objectiveInstruction = `\n- CAMPAIGN OBJECTIVE: BRANDING (Định vị Thương hiệu & Giới thiệu dịch vụ).
  Strategy & Balance:
  * 70% - 80% of topics MUST focus directly on "${brandName}": positioning, core USP, product engine demystified, feature deep-dives, before/after comparisons, customer trust signals, and real-world solution showcases.
  * 20% - 30% of topics provide supporting industry context and trend analysis.`
    } else {
      objectiveInstruction = `\n- CAMPAIGN OBJECTIVE: HYBRID (50% Engagement + 50% Sales Conversion).
  Strategy: Alternate daily — 50% broad domain engagement posts and 50% direct "${brandName}" product/service showcases.`
    }

    let nurturePromptPart = ''
    if (nurtureMode) {
      nurturePromptPart = `\n- NEW PAGE NURTURE MODE (nurtureMode = true): You need to self-propose a list of new Fanpages/Communities directly relevant to "${brandName}"'s industry in the "proposedNewPages" field (each with "name" and "category").`
    }

    // Agent Reach Real-Time Search is decoupled to Just-In-Time execution right before post generation (Cron)
    // Step 1 saves the sources & crawl configuration without executing redundant live searches.
    const contextMarkdown = webContext ? `\n\n${webContext}` : ''
    const platformInstruction = this.buildPlatformMediaInstruction(accountTypes, dto.mediaTypeFilter)
    const brandInstruction = this.buildBrandInstruction(brand)

    const { code: targetLangCode, name: targetLangName, instruction: languageInstruction } = this.resolveLanguageInstruction(dto.language)

    let timeInstruction = ''
    if (dto.startTime) {
      timeInstruction = `\n- CAMPAIGN START TIME RESTRICTION (Day 1): The campaign starts on Day 1 at "${dto.startTime}".
CRITICAL REQUIREMENT FOR DAY 1: All post milestones for Day 1 (dayNumber: 1) MUST have "postTime" scheduled STRICTLY AFTER "${dto.startTime}" (between "${dto.startTime}" and "23:00"). DO NOT schedule any Day 1 posts before "${dto.startTime}". For Day 2 onwards, post times can be anytime during active hours (07:00 - 22:30).`
    }

    const systemPrompt = `You are an elite Chief Marketing Officer (CMO).

Your mission: Deeply analyze the product details and brand information provided below to generate a 100% SPECIFIC, HIGH-CONVERTING content calendar tailored for:
- BRAND/PRODUCT NAME: "${brandName}"
- PRODUCT DETAILS & FEATURES: "${brandFullDescription}"
- MAIN WEBSITE: "${websiteUrl || 'No website provided (Analyze based on product details)'}"${contextMarkdown}

CRITICAL MANDATES:
1. ${languageInstruction}
2. ADHERE STRICTLY TO CAMPAIGN OBJECTIVE & STRATEGY:${objectiveInstruction}${timeInstruction}
3. TOPIC SPECIFICITY:
- 100% of topic titles and briefs MUST be specific, engaging, and relevant to "${brandName}" and its domain.
- FORBIDDEN: Generic placeholders like "Product", "Service", "Day X (Post Y)", or repetitive templates.
- Every post must have a distinct angle (e.g. pain point breakdown, tutorial, ROI proof, comparison, industry trend, customer story).

CONTENT STRATEGY:${brandInstruction}

MEDIA TYPE SELECTION:${platformInstruction}

OUTPUT FORMAT REQUIREMENTS:
- Respond IMMEDIATELY with raw valid JSON starting with '{' and ending with '}'. NO markdown fences, NO preamble.
- The JSON object must contain:
  "name": Campaign title in ${targetLangName},
  "objective": "${objective}",
  "durationDays": ${durationDays},
  "dailyMilestones": array of milestone objects,
  "proposedNewPages": array of { "name": string, "category": string },
  "ceoReviewNotes": strategic executive summary in ${targetLangName}
- The "dailyMilestones" array MUST contain EXACTLY ${durationDays} campaign days. ${frequencyInstruction}
- Each milestone object MUST contain:
  + "dayNumber": integer (1 to ${durationDays})
  + "postTime": dynamic time in HH:MM format (MUST vary naturally across days and slots, e.g. 07:45, 08:20, 09:35, 11:40, 12:50, 14:15, 18:25, 20:10, 21:35. NEVER repeat fixed identical times across days!)
  + "topic": specific, catchy post title written 100% in ${targetLangName}
  + "brief": tactical content outline (15-25 words) written 100% in ${targetLangName}
  + "contentType": one of (SHORT_FORM, LONG_FORM, STORYTELLING, DIRECT_PRODUCT_SALES)
  + "assetType": one of (SINGLE_IMAGE, MULTI_IMAGE, VIDEO). IMPORTANT: When connected to TikTok and post uses images, assetType MUST be "MULTI_IMAGE"!
  + "imageCount": integer (for TikTok photo carousels: minimum 2 to 6; for MULTI_IMAGE non-TikTok: 2 to 6; for SINGLE_IMAGE non-TikTok: 1; 0 for VIDEO)
  + "videoCount": integer (1 for VIDEO, 0 for image posts)
  + "aspectRatio": AI-selected visual ratio: "9:16" (vertical full-screen, ideal for TikTok carousels & video reels), "4:5" (portrait feed), "1:1" (square carousel/quote), "16:9" (widescreen/landscape), or "3:4" (portrait photo). YOU MUST intelligently choose the best ratio for each post; DO NOT default all to 1:1!
  + "isTrendReactive": boolean (true for real-time trend posts, false for core brand posts)${nurturePromptPart}`

    const targetModel = dto.plannerModel || config.agent?.defaultModel || 'one'

    let textOutput = ''
    let omniClient: OpenAI | null = null
    try {
      let agentBaseUrl = config.agent?.baseUrl
      agentBaseUrl = agentBaseUrl.replace(/\/messages\/?$/, '')
      if (!agentBaseUrl.includes('/v1')) {
        agentBaseUrl += '/v1'
      }

      const agentApiKey = config.agent?.apiKey || 'omniroute'
      omniClient = new OpenAI({
        baseURL: agentBaseUrl,
        apiKey: agentApiKey,
        timeout: 180000,
      })

      const res = await omniClient.chat.completions.create({
        model: targetModel,
        messages: [{ role: 'user', content: systemPrompt }],
        max_tokens: 8192,
        temperature: 0.7,
      })

      textOutput = res.choices?.[0]?.message?.content || ''
    } catch (err: any) {
      this.logger.error(`CampaignService OmniRoute execution failed: ${err.message}`)
      throw new Error(`Lỗi kết nối AI OmniRouter (${targetModel}): ${err.message}`)
    }

    const parsed = this.parseJson(textOutput)
    let milestones = parsed?.dailyMilestones || parsed?.milestones || (Array.isArray(parsed) ? parsed : [])
    const proposedNewPages = parsed?.proposedNewPages || []

    if (!milestones || milestones.length === 0) {
      throw new Error(`AI không thể tạo cấu trúc JSON hợp lệ cho chiến dịch. Vui lòng thử lại!`)
    }

    // If multi-posts per day requested and any post slots are missing, use AI to generate missing slots
    if (postsPerDay > 1 && omniClient) {
      const groupedByDay = new Map<number, any[]>()
      for (const m of milestones) {
        const d = Number(m.dayNumber) || 1
        if (!groupedByDay.has(d)) groupedByDay.set(d, [])
        groupedByDay.get(d)!.push(m)
      }

      const missingSpecs: Array<{ dayNumber: number; postIndex: number; postTime: string; existingTopics: string[] }> = []

      for (let d = 1; d <= durationDays; d++) {
        const dayItems = groupedByDay.get(d) || []
        for (let p = dayItems.length; p < postsPerDay; p++) {
          missingSpecs.push({
            dayNumber: d,
            postIndex: p,
            postTime: this.getDynamicFallbackPostTime(d, p, postsPerDay),
            existingTopics: dayItems.map((item: any) => item.topic).filter(Boolean),
          })
        }
      }

      if (missingSpecs.length > 0) {
        const extraMilestones = await this.generateMissingMilestonesWithAi(
          omniClient,
          targetModel,
          brandName,
          brandFullDescription,
          targetLangName,
          missingSpecs,
          dto.mediaTypeFilter,
          accountTypes.some((t: string) => t.toUpperCase() === 'TIKTOK'),
        )

        for (const em of extraMilestones) {
          const d = Number(em.dayNumber) || 1
          if (!groupedByDay.has(d)) groupedByDay.set(d, [])
          groupedByDay.get(d)!.push(em)
        }

        const reassembled: any[] = []
        for (let d = 1; d <= durationDays; d++) {
          const items = groupedByDay.get(d) || []
          for (const it of items) reassembled.push(it)
        }
        milestones = reassembled
      }
    }

    const normalizedMilestones = this.normalizeMilestones(milestones, dto)
    const adjustedMilestones = this.adjustDay1Times(normalizedMilestones, dto.startTime)

    return {
      name: campaignName,
      objective,
      durationDays,
      dailyMilestones: adjustedMilestones,
      proposedNewPages,
      ceoReviewNotes: parsed?.ceoReviewNotes || (targetLangCode.startsWith('vi')
        ? `Kế hoạch marketing ${durationDays} ngày cho ${brandName} đã được phê duyệt và tối ưu hóa toàn diện theo mục tiêu chiến dịch.`
        : targetLangCode.startsWith('zh')
        ? `${brandName} 的 ${durationDays} 天营销计划已成功审核并针对活动目标进行了优化。`
        : targetLangCode.startsWith('ja')
        ? `${brandName} の ${durationDays} 日間マーケティング計画が承認され、キャンペーン目的に合わせて最適化されました。`
        : targetLangCode.startsWith('ko')
        ? `${brandName}의 ${durationDays}일 마케팅 계획이 승인되었으며 캠페인 목표에 맞춰 최적화되었습니다.`
        : `The ${durationDays}-day marketing plan for ${brandName} has been approved and optimized for the campaign objective.`),
      enableAgentReach: Boolean(dto.enableAgentReach),
      agentReachSources: dto.agentReachSources || [],
      researchQuery: dto.researchQuery || '',
      crawlUrls: dto.crawlUrls || [],
      websiteUrl: dto.websiteUrl || '',
    }
  }

  /**
   * Real-time SSE Stream for AI Campaign Planning with English status updates
   */
  planCampaignStream(dto: PlanCampaignAiInput): Observable<any> {
    this.logger.log(`planCampaignStream AI received input dto: ${JSON.stringify(dto)}`)
    return new Observable((subscriber) => {
      ; (async () => {
        try {
          // 1. Resolving Step
          subscriber.next({
            type: 'progress',
            step: 'RESOLVING',
            message: '🔍 Resolving brand data & scraping website context...',
            percent: 15,
          })

          const durationDays = Math.max(1, Math.min(Number(dto.durationDays) || 15, 15))
          const crawlUrls = Array.isArray(dto.crawlUrls) ? dto.crawlUrls : []
          const websiteUrl = dto.websiteUrl?.trim() || ''
          const { context: webContext, title: webTitle, desc: webDesc } = await this.scrapeWebContext(websiteUrl, crawlUrls)

          // 2. Analyzing Step
          subscriber.next({
            type: 'progress',
            step: 'ANALYZING',
            message: '🤖 AI CMO analyzing strategy & drafting content milestones...',
            percent: 45,
          })

          const postFrequency = dto.postFrequency || 'AUTO'
          const objective = dto.objective || 'ENGAGEMENT'
          const rawDetails = dto.productDetails?.trim() || ''
          const nurtureMode = dto.nurtureMode ?? false
          const accountTypes = Array.isArray(dto.accountTypes) ? dto.accountTypes : []
          const brand = dto.brand || null

          const brandName = this.resolveEffectiveBrandName(brand, websiteUrl, webTitle, dto.name || '', rawDetails)

          // Enforce strict validation — fail fast if insufficient info provided
          this.validatePlanningInput(dto, brandName, webContext, webTitle, webDesc)

          const brandFullDescription = [brandName, webTitle, webDesc, rawDetails].filter(Boolean).join(' | ')

          let objectiveInstruction = ''
          if (objective === 'ENGAGEMENT') {
            objectiveInstruction = `\n- CAMPAIGN OBJECTIVE: ENGAGEMENT (Tăng tương tác tự nhiên & Kéo Fan).
  Strategy & Balance:
  * 70% - 80% of topics MUST be broad domain value/insights, industry challenges, educational tips, debate polls, pain point discussions, and niche news extracted from the website content & product details. These posts SHOULD NOT force the brand name "${brandName}" into every title or do direct sales promotion. Focus on creating high-engagement content for practitioners/target audience in this domain.
  * 20% - 30% of topics can subtly feature "${brandName}" as a case study, tool reference, or practical example.
  * FORBIDDEN: Making 100% of posts sound like direct promotional ads for "${brandName}".`
          } else if (objective === 'BRANDING') {
            objectiveInstruction = `\n- CAMPAIGN OBJECTIVE: BRANDING (Định vị Thương hiệu & Giới thiệu dịch vụ).
  Strategy & Balance:
  * 70% - 80% of topics MUST focus directly on "${brandName}": positioning, core USP, product engine demystified, feature deep-dives, before/after comparisons, customer trust signals, and real-world solution showcases.
  * 20% - 30% of topics provide supporting industry context and trend analysis.`
          } else {
            objectiveInstruction = `\n- CAMPAIGN OBJECTIVE: HYBRID (50% Engagement + 50% Sales Conversion).
  Strategy: Alternate daily — 50% broad domain engagement posts and 50% direct "${brandName}" product/service showcases.`
          }

          const platformInstruction = this.buildPlatformMediaInstruction(accountTypes, dto.mediaTypeFilter)
          const brandInstruction = this.buildBrandInstruction(brand)

          const { code: targetLangCode, name: targetLangName, instruction: languageInstruction } = this.resolveLanguageInstruction(dto.language)

          const streamRawP = dto.postsPerDay !== undefined ? Number(dto.postsPerDay) : 0
          let targetPostsPerDay = 2
          let streamFrequencyInstruction = ''
          if (streamRawP === 12) {
            targetPostsPerDay = 2
            streamFrequencyInstruction = `\n- POST FREQUENCY MANDATE: Flexible 1 to 2 posts per day. For each campaign day (dayNumber 1 to ${durationDays}), dynamically generate 1 or 2 separate post milestones with dynamic postTimes and unique topics that vary naturally day by day.`
          } else if (streamRawP === 23) {
            targetPostsPerDay = 3
            streamFrequencyInstruction = `\n- POST FREQUENCY MANDATE: Flexible 2 to 3 posts per day. For each campaign day (dayNumber 1 to ${durationDays}), dynamically generate 2 or 3 separate post milestones with dynamic postTimes and unique topics that vary naturally day by day.`
          } else if (streamRawP === 0 || dto.postsPerDay === undefined) {
            targetPostsPerDay = 2
            streamFrequencyInstruction = `\n- POST FREQUENCY MANDATE: AI Dynamic arrangement (1 to 3 posts per day). You (the AI) dynamically allocate 1, 2, or 3 posts per day based on campaign pacing, content depth, and marketing strategy. Do not default to 1 post per day.`
          } else if (streamRawP > 1) {
            targetPostsPerDay = Math.min(3, streamRawP)
            const totalExpected = durationDays * targetPostsPerDay
            streamFrequencyInstruction = `\n- CRITICAL MULTI-POST MANDATE: Each day (dayNumber 1 to ${durationDays}) MUST HAVE EXACTLY ${targetPostsPerDay} SEPARATE POST MILESTONES.
            Total items in "dailyMilestones" array MUST BE EXACTLY ${totalExpected} (${durationDays} days x ${targetPostsPerDay} posts/day).
            For each day, all ${targetPostsPerDay} milestones must have:
            - DYNAMIC, REALISTIC postTime values that naturally vary day by day and slot by slot across peak audience windows (e.g. morning slot 07:35-09:40, midday slot 11:45-14:25, evening slot 18:35-21:40 with varying minutes like 08:15, 08:45, 12:20, 13:10, 14:05, 18:40, 19:25, 20:35). STRICTLY FORBIDDEN: repeating the exact same hours and minutes across different days!
            - Distinct, non-overlapping creative topics strictly in "${targetLangName}".
            - Distinct briefs strictly in "${targetLangName}".
            - Varied media asset types and varied aspect ratios.`
          } else {
            targetPostsPerDay = 1
            streamFrequencyInstruction = `\n- POST FREQUENCY: Exactly 1 post per day (total ${durationDays} posts in dailyMilestones), varying postTime naturally day by day.`
          }

          let timeInstruction = ''
          if (dto.startTime) {
            timeInstruction = `\n- CAMPAIGN START TIME RESTRICTION (Day 1): The campaign starts on Day 1 at "${dto.startTime}".
CRITICAL REQUIREMENT FOR DAY 1: All post milestones for Day 1 (dayNumber: 1) MUST have "postTime" scheduled STRICTLY AFTER "${dto.startTime}" (between "${dto.startTime}" and "23:00"). DO NOT schedule any Day 1 posts before "${dto.startTime}". For Day 2 onwards, post times can be anytime during active hours (07:00 - 22:30).`
          }

          const systemPrompt = `You are a professional Chief Marketing Officer (CMO).

Your mission: Deeply analyze the product details and brand information provided below to generate a 100% SPECIFIC content calendar tailored for:
- BRAND/PRODUCT NAME: "${brandName}"
- PRODUCT DETAILS & FEATURES: "${brandFullDescription}"
- MAIN WEBSITE: "${websiteUrl || 'No website provided (Analyze based on product details)'}"${webContext ? `\n\n${webContext}` : ''}

CRITICAL MANDATES FOR FAST GENERATION:
1. ${languageInstruction}
2. BREVITY: Keep each "brief" concise (15-25 words) so JSON outputs rapidly.
3. ADHERE STRICTLY TO CAMPAIGN OBJECTIVE & RATIO:${objectiveInstruction}${streamFrequencyInstruction}${timeInstruction}
4. TOPIC SPECIFICITY & GOAL RATIO:
- For ENGAGEMENT: 70-80% of topic titles focus on domain topics/pain points without forcing "${brandName}" into every title. 20-30% feature "${brandName}".
- For BRANDING: 70-80% of topic titles explicitly mention "${brandName}" or its specific features.
- FORBIDDEN: Generic placeholder words like "Product", "Service", "My Brand", "Day X (Post Y)". Use real domain concepts or real brand name "${brandName}".

MEDIA TYPE DECISION (IMPORTANT):
- Choose assetType for EVERY milestone: SINGLE_IMAGE, MULTI_IMAGE, or VIDEO.${platformInstruction}${brandInstruction}

OUTPUT FORMAT REQUIREMENTS:
- You MUST start your response IMMEDIATELY with the raw '{' character. Do NOT write any introduction text (such as 'I am generating...', 'Here is the plan...'), and do NOT wrap in markdown code blocks.
- The JSON object must have keys: "name", "objective", "durationDays", "dailyMilestones" (array of daily items), "proposedNewPages", "ceoReviewNotes".
- Each milestone item must have:
  + "dayNumber": integer (1 to ${durationDays})
  + "postTime": dynamic time in HH:MM format (MUST vary naturally across days and slots, e.g. 07:45, 08:20, 09:35, 11:40, 12:50, 14:15, 18:25, 20:10, 21:35. NEVER repeat fixed identical times across days!)
  + "topic": specific, catchy post title written 100% in ${targetLangName}
  + "brief": tactical content outline (15-25 words) written 100% in ${targetLangName}
  + "contentType": one of (SHORT_FORM, LONG_FORM, STORYTELLING, DIRECT_PRODUCT_SALES)
  + "assetType": one of (SINGLE_IMAGE, MULTI_IMAGE, VIDEO). IMPORTANT: When connected to TikTok and post uses images, assetType MUST be "MULTI_IMAGE"!
  + "imageCount": integer (for TikTok photo carousels: minimum 2 to 6; for MULTI_IMAGE non-TikTok: 2 to 6; for SINGLE_IMAGE non-TikTok: 1; 0 for VIDEO)
  + "videoCount": integer (1 for VIDEO, 0 for image posts)
  + "aspectRatio": AI-selected visual ratio: "9:16" (vertical full-screen, ideal for TikTok carousels & video reels), "4:5" (portrait feed), "1:1" (square carousel/quote), "16:9" (widescreen/landscape), or "3:4" (portrait photo). YOU MUST intelligently choose the best ratio for each post; DO NOT default all to 1:1!
- If target posts per day is ${targetPostsPerDay}, remember to include ${targetPostsPerDay} distinct milestone objects for each dayNumber (total ${durationDays * targetPostsPerDay} milestones).`

          // 3. Generating Step
          subscriber.next({
            type: 'progress',
            step: 'GENERATING',
            message: '📝 Structuring daily milestones & asset recommendations...',
            percent: 80,
          })

          let targetModel = dto.plannerModel || config.agent?.defaultModel || 'one'
          let textOutput = ''

          let omniClient: OpenAI | null = null
          try {
            let agentBaseUrl = config.agent?.baseUrl
            agentBaseUrl = agentBaseUrl.replace(/\/messages\/?$/, '')
            if (!agentBaseUrl.endsWith('/v1')) {
              agentBaseUrl = agentBaseUrl.replace(/\/+$/, '')
              if (!agentBaseUrl.includes('/v1')) {
                agentBaseUrl += '/v1'
              }
            }

            const agentApiKey = config.agent?.apiKey || 'omniroute'
            omniClient = new OpenAI({
              baseURL: agentBaseUrl,
              apiKey: agentApiKey,
              timeout: 180000,
            })

            const stream = await omniClient.chat.completions.create({
              model: targetModel,
              messages: [{ role: 'user', content: systemPrompt }],
              max_tokens: 8192,
              temperature: 0.7,
              stream: true,
            })

            const chunks: string[] = []
            let lastPing = Date.now()

            for await (const chunk of stream) {
              const delta = chunk.choices?.[0]?.delta?.content
              if (delta) chunks.push(delta)

              if (Date.now() - lastPing > 2500) {
                lastPing = Date.now()
                subscriber.next({
                  type: 'progress',
                  step: 'GENERATING',
                  message: `🤖 AI writing content plan milestones (${chunks.length} tokens)...`,
                  percent: 85,
                })
              }
            }
            textOutput = chunks.join('')
          } catch (err: any) {
            this.logger.error(`CampaignService OmniRoute execution failed: ${err.stack || err.message}`)
            subscriber.next({
              type: 'error',
              error: `Lỗi kết nối AI OmniRouter (${targetModel}): ${err.message}`,
            })
            subscriber.complete()
            return
          }

          const parsed = this.parseJson(textOutput)
          let milestones = parsed?.dailyMilestones || parsed?.milestones || parsed?.daily_milestones || parsed?.plan || (Array.isArray(parsed) ? parsed : [])
          const proposedNewPages = parsed?.proposedNewPages || parsed?.proposed_new_pages || []

          if (!milestones || milestones.length === 0) {
            this.logger.error(`CampaignService JSON parse failed. raw textOutput (${textOutput.length} chars):\n${textOutput}`)
            subscriber.next({
              type: 'error',
              error: `AI không thể tạo cấu trúc JSON hợp lệ (${textOutput.length} ký tự). Vui lòng thử lại. Output preview: ${textOutput.slice(0, 150)}...`,
            })
            subscriber.complete()
            return
          }

          // Expand milestones if targetPostsPerDay > 1 and AI returned fewer posts than requested (PURE AI GENERATION)
          if (targetPostsPerDay > 1 && omniClient) {
            const groupedByDay = new Map<number, any[]>()
            for (const m of milestones) {
              const d = Number(m.dayNumber) || 1
              if (!groupedByDay.has(d)) groupedByDay.set(d, [])
              groupedByDay.get(d)!.push(m)
            }

            const missingSpecs: Array<{ dayNumber: number; postIndex: number; postTime: string; existingTopics: string[] }> = []

            for (let d = 1; d <= durationDays; d++) {
              const dayItems = groupedByDay.get(d) || []
              for (let p = dayItems.length; p < targetPostsPerDay; p++) {
                missingSpecs.push({
                  dayNumber: d,
                  postIndex: p,
                  postTime: this.getDynamicFallbackPostTime(d, p, targetPostsPerDay),
                  existingTopics: dayItems.map((item: any) => item.topic).filter(Boolean),
                })
              }
            }

            if (missingSpecs.length > 0) {
              subscriber.next({
                type: 'progress',
                step: 'GENERATING',
                message: `🤖 AI writing ${missingSpecs.length} additional unique post angles in ${targetLangName}...`,
                percent: 92,
              })

              const extraMilestones = await this.generateMissingMilestonesWithAi(
                omniClient,
                targetModel,
                brandName,
                brandFullDescription,
                targetLangName,
                missingSpecs,
                dto.mediaTypeFilter,
                dto.accountTypes?.some((t: string) => t.toUpperCase() === 'TIKTOK'),
              )

              for (const em of extraMilestones) {
                const d = Number(em.dayNumber) || 1
                if (!groupedByDay.has(d)) groupedByDay.set(d, [])
                groupedByDay.get(d)!.push(em)
              }
            }

            const reassembled: any[] = []
            for (let d = 1; d <= durationDays; d++) {
              const items = groupedByDay.get(d) || []
              for (const it of items) reassembled.push(it)
            }
            milestones = reassembled
          }

          const normalizedMilestones = this.normalizeMilestones(milestones, dto)

          const campaignName = dto.name?.trim() || parsed?.name || `${brandName} Marketing Campaign`
          const defaultCeoNotes: Record<string, string> = {
            vi: `Kế hoạch marketing ${durationDays} ngày cho ${brandName} đã được phê duyệt và tối ưu hóa toàn diện theo mục tiêu chiến dịch.`,
            en: `The ${durationDays}-day marketing plan for ${brandName} has been approved and optimized for the campaign objective.`,
            zh: `${brandName} 的 ${durationDays} 天营销计划已成功审核并针对活动目标进行了优化。`,
            ja: `${brandName} の ${durationDays} 日間マーケティング計画が承認され、キャンペーン目的に合わせて最適化されました。`,
            ko: `${brandName}의 ${durationDays}일 마케팅 계획이 승인되었으며 캠페인 목표에 맞춰 최적화되었습니다.`,
            fr: `Le plan marketing de ${durationDays} jours pour ${brandName} a été validé et optimisé.`,
            de: `Der ${durationDays}-tägige Marketingplan für ${brandName} wurde genehmigt und optimiert.`,
            es: `El plan de marketing de ${durationDays} días para ${brandName} ha sido aprobado y optimizado.`,
          }
          const fallbackCeoNote = defaultCeoNotes[targetLangCode.split('-')[0]] || defaultCeoNotes['vi']

          const adjustedMilestones = this.adjustDay1Times(normalizedMilestones, dto.startTime)

          const resultData = {
            name: campaignName,
            objective,
            durationDays,
            dailyMilestones: adjustedMilestones,
            proposedNewPages,
            ceoReviewNotes: parsed?.ceoReviewNotes || fallbackCeoNote,
          }

          // 4. Complete Step
          subscriber.next({
            type: 'complete',
            data: resultData,
          })
          subscriber.complete()
        } catch (error: any) {
          subscriber.next({
            type: 'error',
            error: error.message || 'Error executing plan stream',
          })
          subscriber.complete()
        }
      })()
    })
  }
}
