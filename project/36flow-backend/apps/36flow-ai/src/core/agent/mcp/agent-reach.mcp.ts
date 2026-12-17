import { createSdkMcpServer, McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk'
import { Injectable, Logger } from '@nestjs/common'
import { z } from 'zod'
import { AiAvailabilityService } from '../../ai-availability'
import { AgentReachService } from '../../agent-reach/agent-reach.service'
import { AgentReachToolName, McpServerName } from '../agent.constants'
import { errorResult, successResult, wrapTool } from './mcp.utils'

const readWebSchema = z.object({
  url: z.string().describe('The web page or post URL to read clean Markdown content from via Jina Reader'),
})

const searchInternetSchema = z.object({
  query: z.string().describe('Search query string or topic for real-time internet research'),
  sources: z.array(z.string()).optional().describe('Optional list of sources: rss, exa, reddit, youtube'),
})

@Injectable()
export class AgentReachMcp {
  private readonly logger = new Logger(AgentReachMcp.name)

  constructor(
    private readonly agentReachService: AgentReachService,
    private readonly aiAvailability: AiAvailabilityService,
  ) {}

  readAgentReachWeb = wrapTool(
    this.logger,
    AgentReachToolName.ReadAgentReachWeb,
    'Read clean Markdown content of a web page, post, or link using Agent-Reach Jina Reader. Auto-launches agent-reach engine if offline.',
    readWebSchema.shape,
    async (args) => {
      try {
        const isRunning = await this.agentReachService.ensureServerRunning()
        if (!isRunning) {
          this.logger.warn(`Agent Reach server is not available for reading ${args.url}`)
        }

        const markdown = await this.agentReachService.readWebMarkdown(args.url)
        if (markdown && markdown.trim()) {
          return successResult(`### Web Content (${args.url})\n\n${markdown}`)
        }

        return errorResult(`Unable to extract web content from ${args.url}. Content was empty or URL reached timeout.`)
      } catch (err: any) {
        return errorResult(`Failed to read web page via Agent-Reach: ${err.message}`)
      }
    },
    this.aiAvailability,
  )

  searchAgentReach = wrapTool(
    this.logger,
    AgentReachToolName.SearchAgentReach,
    'Search real-time internet context, trending topics, RSS news feeds, and community discussions via Agent-Reach.',
    searchInternetSchema.shape,
    async (args) => {
      try {
        const isRunning = await this.agentReachService.ensureServerRunning()
        if (!isRunning) {
          return errorResult('Agent Reach server is not available for internet search.')
        }

        const context = await this.agentReachService.gatherRealtimeContext({
          researchQuery: args.query,
          sources: args.sources,
        })

        if (context && context.trim()) {
          return successResult(context)
        }

        return errorResult(`No search results found for query: "${args.query}"`)
      } catch (err: any) {
        return errorResult(`Failed to execute search via Agent-Reach: ${err.message}`)
      }
    },
    this.aiAvailability,
  )

  readonly server: McpSdkServerConfigWithInstance = createSdkMcpServer({
    name: McpServerName.AgentReach,
    version: '1.0.0',
    tools: [
      this.readAgentReachWeb,
      this.searchAgentReach,
    ],
  })
}
