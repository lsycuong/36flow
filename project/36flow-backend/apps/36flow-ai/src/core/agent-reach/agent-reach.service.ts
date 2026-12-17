import { Injectable, Logger } from '@nestjs/common'
import fetch from 'node-fetch'

export interface AgentReachQueryOptions {
  researchQuery?: string
  sources?: string[]
  crawlUrls?: string[]
  websiteUrl?: string
  lang?: string
}

export const POPULAR_RSS_MAP: Record<string, string> = {
  // Việt Nam
  vnexpress: 'https://vnexpress.net/rss/tin-moi-nhat.rss',
  'vnexpress.net': 'https://vnexpress.net/rss/tin-moi-nhat.rss',
  tuoitre: 'https://tuoitre.vn/rss/tin-moi-nhat.rss',
  'tuoitre.vn': 'https://tuoitre.vn/rss/tin-moi-nhat.rss',
  dantri: 'https://dantri.com.vn/rss/home.rss',
  'dantri.com.vn': 'https://dantri.com.vn/rss/home.rss',
  thanhnien: 'https://thanhnien.vn/rss/home.rss',
  'thanhnien.vn': 'https://thanhnien.vn/rss/home.rss',
  vietnamnet: 'https://vietnamnet.vn/rss/tin-moi-nhat.rss',
  'vietnamnet.vn': 'https://vietnamnet.vn/rss/tin-moi-nhat.rss',
  cafef: 'https://cafef.vn/tin-moi-nhat.rss',
  'cafef.vn': 'https://cafef.vn/tin-moi-nhat.rss',
  genk: 'https://genk.vn/rss/tin-moi-nhat.rss',
  'genk.vn': 'https://genk.vn/rss/tin-moi-nhat.rss',
  vtv: 'https://vtv.vn/tin-moi-nhat.rss',
  'vtv.vn': 'https://vtv.vn/tin-moi-nhat.rss',
  tinhte: 'https://tinhte.vn/rss',
  'tinhte.vn': 'https://tinhte.vn/rss',
  znews: 'https://znews.vn/rss',
  zing: 'https://znews.vn/rss',
  zingnews: 'https://znews.vn/rss',
  laodong: 'https://laodong.vn/rss/home.rss',
  'laodong.vn': 'https://laodong.vn/rss/home.rss',
  vneconomy: 'https://vneconomy.vn/rss',
  'vneconomy.vn': 'https://vneconomy.vn/rss',
  kenh14: 'https://kenh14.vn/home.rss',
  'kenh14.vn': 'https://kenh14.vn/home.rss',

  // Quốc tế & Công nghệ
  techcrunch: 'https://techcrunch.com/feed/',
  'techcrunch.com': 'https://techcrunch.com/feed/',
  hackernews: 'https://news.ycombinator.com/rss',
  ycombinator: 'https://news.ycombinator.com/rss',
  'dev.to': 'https://dev.to/feed',
  bbc: 'http://feeds.bbci.co.uk/news/rss.xml',
  'bbc.com': 'http://feeds.bbci.co.uk/news/rss.xml',
  cnn: 'http://rss.cnn.com/rss/edition.rss',
  'cnn.com': 'http://rss.cnn.com/rss/edition.rss',
  producthunt: 'https://www.producthunt.com/feed',
  theverge: 'https://www.theverge.com/rss/index.xml',
  'theverge.com': 'https://www.theverge.com/rss/index.xml',
  wired: 'https://www.wired.com/feed/rss',
  'wired.com': 'https://www.wired.com/feed/rss',
  medium: 'https://medium.com/feed/tag/technology',
}

const DEFAULT_RSS_FEEDS = [
  'https://vnexpress.net/rss/tin-moi-nhat.rss',
  'https://tuoitre.vn/rss/tin-moi-nhat.rss',
  'https://cafef.vn/tin-moi-nhat.rss',
  'https://techcrunch.com/feed/',
  'https://news.ycombinator.com/rss',
]

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

@Injectable()
export class AgentReachService {
  private readonly logger = new Logger(AgentReachService.name)
  private readonly baseUrl = process.env['AGENT_REACH_URL'] || 'http://localhost:3050'

  private isSpawning = false
  private readonly cache = new Map<string, CacheEntry<any>>()
  private readonly CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes TTL

  /**
   * Helper: Get item from memory cache if not expired
   */
  private getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key)
      return null
    }
    return entry.data as T
  }

  /**
   * Helper: Set item into memory cache
   */
  private setCache<T>(key: string, data: T, ttlMs = this.CACHE_TTL_MS): void {
    if (this.cache.size > 200) {
      const firstKey = this.cache.keys().next().value
      if (firstKey) this.cache.delete(firstKey)
    }
    this.cache.set(key, { data, expiresAt: Date.now() + ttlMs })
  }

  /**
   * Check if Agent Reach server at http://localhost:3050 is reachable
   */
  async checkHealth(): Promise<boolean> {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 1500)
      const res = await fetch(`${this.baseUrl}/api/status`, { signal: controller.signal })
      clearTimeout(timer)
      return res.ok
    } catch {
      return false
    }
  }

  /**
   * Ensures Agent Reach server is running. Auto-spawns background process if offline.
   */
  async ensureServerRunning(): Promise<boolean> {
    const isReady = await this.checkHealth()
    if (isReady) return true

    if (this.isSpawning) return false
    this.isSpawning = true

    try {
      const fs = await import('fs')
      const path = await import('path')
      const { spawn } = await import('child_process')

      const customEnvDir = process.env['AGENT_REACH_DIR']
      const possibleDirs = [
        ...(customEnvDir ? [path.resolve(customEnvDir)] : []),
        path.resolve(process.cwd(), '../agent-reach'),
        path.resolve(process.cwd(), '../../agent-reach'),
        path.resolve(process.cwd(), '../../../agent-reach'),
        path.resolve(process.cwd(), 'project/agent-reach'),
        path.resolve(process.cwd(), '../36flow-agent/project/agent-reach'),
        path.resolve(process.cwd(), '../../36flow-agent/project/agent-reach'),
        path.resolve(process.cwd(), '../../../36flow-agent/project/agent-reach'),
      ]

      let targetDir = ''
      for (const dir of possibleDirs) {
        if (fs.existsSync(path.join(dir, 'server.js'))) {
          targetDir = dir
          break
        }
      }

      if (targetDir) {
        this.logger.log(`[Auto-Launch] Spawning Agent Reach server (node server.js) in ${targetDir}...`)
        const child = spawn('node', ['server.js'], {
          cwd: targetDir,
          detached: true,
          stdio: 'ignore',
          windowsHide: true,
        })
        child.unref()

        for (let i = 0; i < 5; i++) {
          await new Promise(r => setTimeout(r, 400))
          if (await this.checkHealth()) {
            this.logger.log('[Auto-Launch] Agent Reach server successfully started on http://localhost:3050!')
            this.isSpawning = false
            return true
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`Failed to auto-launch Agent Reach server: ${err.message}`)
    } finally {
      this.isSpawning = false
    }

    return false
  }

  /**
   * Resolves a raw domain or shortcut name (e.g., 'dantri', 'tuoitre.vn') into a valid RSS Feed URL.
   */
  resolveRssUrl(input: string): string {
    if (!input || typeof input !== 'string') return ''
    const clean = input.trim().toLowerCase().replace(/^https?:\/\//i, '').replace(/\/$/, '')
    if (POPULAR_RSS_MAP[clean]) {
      return POPULAR_RSS_MAP[clean]
    }
    if (/^https?:\/\//i.test(input.trim())) {
      return input.trim()
    }
    return `https://${clean}/rss`
  }

  /**
   * Direct XML parser for RSS/Atom feeds (zero dependencies, 100% resilient fallback)
   */
  private parseXmlFeed(xml: string): Array<{ title: string; link: string; summary: string; pubDate?: string }> {
    const items: Array<{ title: string; link: string; summary: string; pubDate?: string }> = []
    const itemRegex = /<item[\s>]([\s\S]*?)<\/item>/gi
    let match: RegExpExecArray | null

    while ((match = itemRegex.exec(xml)) !== null && items.length < 15) {
      const block = match[1]
      const titleMatch = /<title(?:[^>]*)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i.exec(block)
      const linkMatch = /<link(?:[^>]*)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i.exec(block)
      const descMatch = /<description(?:[^>]*)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i.exec(block)
      const dateMatch = /<pubDate(?:[^>]*)>([\s\S]*?)<\/pubDate>/i.exec(block)

      const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : ''
      const link = linkMatch ? linkMatch[1].trim() : ''
      const summary = descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : ''
      const pubDate = dateMatch ? dateMatch[1].trim() : ''

      if (title && (link || summary)) {
        items.push({ title, link, summary: summary.substring(0, 200), pubDate })
      }
    }

    return items
  }

  /**
   * Real-Time Breaking News Search via Google News RSS (Instant, 100% Free, No API key needed)
   */
  async fetchGoogleNews(
    query: string,
    lang = 'vi',
  ): Promise<Array<{ title: string; link: string; summary: string; pubDate?: string }>> {
    if (!query || !query.trim()) return []

    const cacheKey = `gnews_${lang}_${query.trim().toLowerCase()}`
    const cached = this.getFromCache<Array<{ title: string; link: string; summary: string }>>(cacheKey)
    if (cached) return cached

    const isVi = lang === 'vi' || /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(query)
    const url = isVi
      ? `https://news.google.com/rss/search?q=${encodeURIComponent(query.trim())}&hl=vi&gl=VN&ceid=VN:vi`
      : `https://news.google.com/rss/search?q=${encodeURIComponent(query.trim())}&hl=en-US&gl=US&ceid=US:en`

    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 4500)
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        signal: controller.signal,
      })
      clearTimeout(timer)

      if (!res.ok) return []
      const xml = await res.text()
      const results = this.parseXmlFeed(xml).slice(0, 6)
      if (results.length > 0) {
        this.setCache(cacheKey, results)
      }
      return results
    } catch (err: any) {
      this.logger.warn(`Google News search failed for "${query}": ${err.message}`)
      return []
    }
  }

  /**
   * Fetch RSS Feed entries via Agent Reach API with direct HTTP fallback
   */
  async fetchRss(url: string): Promise<Array<{ title: string; link: string; summary: string }>> {
    const targetUrl = this.resolveRssUrl(url)
    if (!targetUrl) return []

    const cacheKey = `rss_${targetUrl}`
    const cached = this.getFromCache<Array<{ title: string; link: string; summary: string }>>(cacheKey)
    if (cached) return cached

    // 1. Try local Agent Reach microservice
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 3500)
      const res = await fetch(`${this.baseUrl}/api/rss/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = (await res.json()) as any
        if (data.success && data.data?.entries?.length > 0) {
          const entries = data.data.entries.slice(0, 5)
          this.setCache(cacheKey, entries)
          return entries
        }
      }
    } catch {}

    // 2. Direct standalone fallback
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 3500)
      const res = await fetch(targetUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
        signal: controller.signal,
      })
      clearTimeout(timer)

      if (res.ok) {
        const xml = await res.text()
        const entries = this.parseXmlFeed(xml).slice(0, 5)
        if (entries.length > 0) {
          this.setCache(cacheKey, entries)
          return entries
        }
      }
    } catch (e: any) {
      this.logger.warn(`Direct RSS fetch failed for (${targetUrl}): ${e.message}`)
    }

    return []
  }

  /**
   * Query a specific platform via Agent Reach API
   */
  async queryPlatform(platform: string, query: string): Promise<any> {
    const cacheKey = `plat_${platform}_${query.trim().toLowerCase()}`
    const cached = this.getFromCache<any>(cacheKey)
    if (cached) return cached

    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 4000)
      const res = await fetch(`${this.baseUrl}/api/platform/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, query, type: 'search' }),
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (!res.ok) return null
      const data = await res.json()
      if (data) {
        this.setCache(cacheKey, data)
      }
      return data
    } catch (e: any) {
      return null
    }
  }

  /**
   * Read full Markdown content of a URL via Jina Web Reader with direct HTTP fallback
   */
  async readWebMarkdown(url: string): Promise<string> {
    if (!url || !url.trim()) return ''

    let targetUrl = url.trim()
    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
      targetUrl = `https://${targetUrl}`
    }

    const cacheKey = `jina_${targetUrl}`
    const cached = this.getFromCache<string>(cacheKey)
    if (cached) return cached

    // 1. Try local Agent Reach server
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 4500)
      const res = await fetch(`${this.baseUrl}/api/web/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = (await res.json()) as any
        if (data.success && data.content) {
          const content = data.content.substring(0, 2500)
          this.setCache(cacheKey, content)
          return content
        }
      }
    } catch {}

    // 2. Direct fallback to Jina Reader endpoint
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 5000)
      const res = await fetch(`https://r.jina.ai/${targetUrl}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
        signal: controller.signal,
      })
      clearTimeout(timer)
      if (res.ok) {
        const text = await res.text()
        const content = text.substring(0, 2500)
        this.setCache(cacheKey, content)
        return content
      }
    } catch (e: any) {
      this.logger.warn(`Failed to read web markdown for ${targetUrl}: ${e.message}`)
    }

    return ''
  }

  /**
   * Gather comprehensive real-time context from Agent Reach Engine (Parallel & Resilient)
   */
  async gatherRealtimeContext(options: AgentReachQueryOptions): Promise<string> {
    const queryStr = (options.researchQuery || options.websiteUrl || 'hot news trending').trim()
    const cacheKey = `context_${queryStr}_${(options.sources || []).join(',')}`
    const cached = this.getFromCache<string>(cacheKey)
    if (cached) return cached

    this.logger.log(`[gatherRealtimeContext] Gathering parallel real-time research for: "${queryStr}"`)

    // Pre-emptively attempt to ensure server is running (non-blocking)
    void this.ensureServerRunning()

    const activeSources = options.sources && options.sources.length > 0
      ? options.sources
      : ['gnews', 'rss', 'youtube', 'reddit', 'exa']

    const resultsBlocks: string[] = []

    // Run searches in PARALLEL for maximum speed (< 3s total latency)
    const tasks: Array<Promise<void>> = []

    // 1. Google News Real-Time Search (Fastest, highest accuracy for any topic)
    if (activeSources.includes('gnews') || !options.sources || options.sources.length === 0) {
      tasks.push(
        (async () => {
          const gnews = await this.fetchGoogleNews(queryStr, options.lang || 'vi')
          if (gnews.length > 0) {
            const list = gnews.map(g => `- **${g.title}**: ${g.summary || ''} (Link: ${g.link})`).join('\n')
            resultsBlocks.push(`### ⚡ Breaking News & Hot Topics (Google News Real-Time):\n${list}`)
          }
        })(),
      )
    }

    // 2. RSS Feeds
    if (activeSources.includes('rss')) {
      tasks.push(
        (async () => {
          const feedEntries = await Promise.allSettled(
            DEFAULT_RSS_FEEDS.slice(0, 3).map(url => this.fetchRss(url)),
          )
          const allEntries: Array<{ title: string; link: string; summary: string }> = []
          for (const res of feedEntries) {
            if (res.status === 'fulfilled' && res.value.length > 0) {
              allEntries.push(...res.value.slice(0, 3))
            }
          }
          if (allEntries.length > 0) {
            const list = allEntries.map(e => `- **${e.title}**: ${e.summary?.substring(0, 150)} (Link: ${e.link})`).join('\n')
            resultsBlocks.push(`### 📰 Top Industry RSS Updates:\n${list}`)
          }
        })(),
      )
    }

    // 3. YouTube Video Trends
    if (activeSources.includes('youtube')) {
      tasks.push(
        (async () => {
          const ytRes = await this.queryPlatform('youtube', queryStr)
          if (ytRes?.rawOutput) {
            resultsBlocks.push(`### 🎥 YouTube Trending Video Topics (${queryStr}):\n${ytRes.rawOutput.substring(0, 800)}`)
          }
        })(),
      )
    }

    // 4. Reddit Community Discussions
    if (activeSources.includes('reddit')) {
      tasks.push(
        (async () => {
          const redditRes = await this.queryPlatform('reddit', queryStr)
          if (redditRes?.rawOutput) {
            resultsBlocks.push(`### 💬 Community Hot Discussions (${queryStr}):\n${redditRes.rawOutput.substring(0, 800)}`)
          }
        })(),
      )
    }

    // 5. Deep-read custom URLs via Jina Reader
    if (options.crawlUrls && options.crawlUrls.length > 0) {
      tasks.push(
        (async () => {
          for (const targetUrl of options.crawlUrls!.slice(0, 2)) {
            const markdown = await this.readWebMarkdown(targetUrl)
            if (markdown) {
              resultsBlocks.push(`### 🌐 Deep-read article content from URL (${targetUrl}):\n${markdown.substring(0, 1500)}`)
            }
          }
        })(),
      )
    }

    // Wait for all concurrent research to settle
    await Promise.allSettled(tasks)

    if (resultsBlocks.length === 0) {
      return ''
    }

    const outputContext =
      `\n\n===================================================\n` +
      `🔥 REAL-TIME INTERNET RESEARCH & NEWS CONTEXT (POWERED BY AGENT REACH):\n` +
      `Utilize the live news items, trending topics, and market facts below to generate realistic, highly engaging, and timely campaign posts:\n\n` +
      resultsBlocks.join('\n\n') +
      `\n===================================================\n`

    this.setCache(cacheKey, outputContext)
    return outputContext
  }
}
