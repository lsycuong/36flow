import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import * as fs from 'node:fs'
import * as http from 'node:http'
import * as https from 'node:https'
import { join } from 'node:path'
import {
  AbortError,
  createSdkMcpServer,
  McpServerConfig,
  Options,
  OutputFormat,
  query,
  SDKMessage,
  SpawnedProcess,
  SpawnOptions,
} from '@anthropic-ai/claude-agent-sdk'
import Anthropic from '@anthropic-ai/sdk'
import { ContentBlockParam } from '@anthropic-ai/sdk/resources'
import { Injectable, Logger, OnModuleInit, Optional } from '@nestjs/common'
import { StorageProvider } from '@yikart/assets'
import {
  AppException,
  getExceptionPayload,
  ResponseCode,
  UserType,
  WithLoggerContext,
} from '@yikart/common'
import {
  AiLogChannel,
  AiLogRepository,
  AiLogStatus,
  AiLogType,
  ContentGenerationTask,
  ContentGenerationTaskRepository,
  ContentGenerationTaskStatus,
} from '@yikart/mongodb'
import { Redlock } from '@yikart/redlock'
import { Request, Response } from 'express'
import { firstValueFrom, from, interval, merge, Observable, of, throwError } from 'rxjs'
import { catchError, concatMap, filter, finalize, first, map, mergeMap, share, skip, takeUntil, tap, timeout } from 'rxjs/operators'
import { z } from 'zod'
import { RedlockKey } from '../../../common/enums'
import { config } from '../../../config'
import { AgentReachService } from '../../agent-reach/agent-reach.service'
import { AiAvailabilityService } from '../../ai-availability'
import { RelayMediaResolverService } from '../../ai/relay-media'
import { AgentReachToolName, BrandsToolName, CampaignsToolName, ChannelsToolName, CLAUDE_CODE_ROUTER_PROVIDER_NAME, HEAVY_VIDEO_ENGINE_SPECS, McpServerName, POLLING_TASK_AGENT_PROMPT, SKILL_ANALYZER_AGENT_PROMPT, SocialCrawlToolName, SYSTEM_PROMPT } from '../agent.constants'
import { ContentBlock, CreateContentGenerationTaskDto } from '../agent.dto'
import { cleanSocialPostText, enhancePrompt, filterHeaders, isInvalidAgentContent, normalizePrompt, sanitizeMessage, shouldFilterSyntheticMessage } from '../agent.utils'
import {
  AgentMessageType,
  AgentMessageVoHelper,
  ContentGenerationTaskAgentChunkVo,
  ContentGenerationTaskChunkVo,
  ContentGenerationTaskErrorChunkVo,
  ContentGenerationTaskInitChunkVo,
  ContentGenerationTaskKeepAliveChunkVo,
  ContentGenerationTaskResultSchema,
  ContentGenerationTaskResultUnionSchema,
} from '../agent.vo'
import { AgentReachMcp } from '../mcp/agent-reach.mcp'
import { ImageEditMcp, ImageEditToolName } from '../mcp/image-edit.mcp'
import { successResult, wrapTool } from '../mcp/mcp.utils'
import { MediaMcp, MediaToolName } from '../mcp/media.mcp'
import { SocialCrawlMcp } from '../mcp/social-crawl.mcp'
import { SubtitleMcp, SubtitleToolName } from '../mcp/subtitle.mcp'
import { UtilMcp, UtilToolName } from '../mcp/util.mcp'
import { VideoUtilsMcp, VideoUtilsToolName } from '../mcp/video-utils.mcp'
import { AideoMcp, AideoToolName } from '../mcp/volcengine/aideo.mcp'
import { DramaRecapMcp, DramaRecapToolName } from '../mcp/volcengine/drama-recap.mcp'
import { StyleTransferMcp, StyleTransferToolName } from '../mcp/volcengine/style-transfer.mcp'
import { VideoEditMcp, VideoEditToolName } from '../mcp/volcengine/video-edit.mcp'

export interface ClaudeQueryOptions {
  includePartialMessages?: boolean
  sessionId?: string
  model?: string
  taskId?: string
  outputFormat?: OutputFormat
  persistSession?: boolean
  availabilityOperation?: string
  isFirstTurn?: boolean
}

type TaskResult = z.infer<typeof ContentGenerationTaskResultUnionSchema>

export interface RuntimeRunningTaskInfo {
  taskId: string
  userId: string
  abortController: AbortController
  claudeCodeProcess?: ReturnType<typeof spawn>
  completionPromise: Promise<void>
  sessionId?: string
}

@Injectable()
export class AgentRuntimeService implements OnModuleInit {
  private readonly logger = new Logger(AgentRuntimeService.name)
  private readonly sessionDir = join(process.cwd(), '.claude-session')
  private readonly projectDir = this.sessionDir.replace(/\//g, '-').replace(/\./g, '-')
  private readonly runningTasks = new Map<string, RuntimeRunningTaskInfo>()

  constructor(
    private readonly mediaMcp: MediaMcp,
    private readonly aideoMcp: AideoMcp,
    private readonly utilMcp: UtilMcp,
    private readonly videoEditMcp: VideoEditMcp,
    private readonly aiLogRepo: AiLogRepository,
    private readonly contentGenerateRepository: ContentGenerationTaskRepository,
    private readonly aiAvailability: AiAvailabilityService,
    private readonly dramaRecapMcp: DramaRecapMcp,
    private readonly videoUtilsMcp: VideoUtilsMcp,
    private readonly styleTransferMcp: StyleTransferMcp,
    private readonly imageEditMcp: ImageEditMcp,
    private readonly subtitleMcp: SubtitleMcp,
    private readonly storageProvider: StorageProvider,
    private readonly agentReachService: AgentReachService,
    private readonly agentReachMcp: AgentReachMcp,
    private readonly socialCrawlMcp: SocialCrawlMcp,
    @Optional() private readonly relayMediaResolver?: RelayMediaResolverService,
  ) { }

  async onModuleInit() {
    this.logger.log('Initializing AgentRuntimeService & pre-warming MCP HTTP connections...')
    // Isolate Claude session directory as an independent clean git root so it never scans backend repo
    try {
      if (!fs.existsSync(this.sessionDir)) {
        fs.mkdirSync(this.sessionDir, { recursive: true })
      }
      const sessionGitDir = join(this.sessionDir, '.git')
      if (!fs.existsSync(sessionGitDir)) {
        fs.mkdirSync(sessionGitDir, { recursive: true })
        fs.writeFileSync(join(sessionGitDir, 'HEAD'), 'ref: refs/heads/main\n')
        fs.writeFileSync(join(sessionGitDir, 'config'), '[core]\n\trepositoryformatversion = 0\n\tfilemode = false\n\tbare = false\n\tlogallrefupdates = true\n')
      }
      const gitIgnoreFile = join(this.sessionDir, '.gitignore')
      if (!fs.existsSync(gitIgnoreFile)) {
        fs.writeFileSync(gitIgnoreFile, '*\n')
      }
    }
    catch (gitBarrierErr) {
      this.logger.warn({ gitBarrierErr }, 'Failed to ensure git barrier in sessionDir')
    }
    Object.assign(http.globalAgent, { keepAlive: true, maxSockets: 200 })
    Object.assign(https.globalAgent, { keepAlive: true, maxSockets: 200 })

    // Auto-eviction for hung tasks in memory (> 45 minutes) to prevent memory leaks
    setInterval(() => {
      const now = Date.now()
      for (const [taskId, taskInfo] of this.runningTasks.entries()) {
        if (taskInfo.abortController.signal.aborted) {
          this.runningTasks.delete(taskId)
        }
      }
    }, 5 * 60 * 1000).unref()

    const endpoints = ['account', 'content', 'statistics', 'channels', 'brands', 'campaigns']
    for (const ep of endpoints) {
      try {
        const url = `${config.serverClient.baseUrl}/${ep}/mcp`
        fetch(url, { method: 'GET' }).catch(() => {})
      }
      catch (e) {
        // ignore warm-up errors
      }
    }
  }

  private getTaskCwd(taskId: string): string {
    return join(this.sessionDir, 'tasks', taskId)
  }

  private getTaskProjectDir(taskId: string): string {
    const taskCwd = this.getTaskCwd(taskId)
    return taskCwd.replace(/\//g, '-').replace(/\./g, '-')
  }

  private getMessageType(chunk: SDKMessage): AgentMessageType.Assistant | AgentMessageType.User | AgentMessageType.Result | AgentMessageType.System | AgentMessageType.StreamEvent | AgentMessageType.ToolProgress | AgentMessageType.AuthStatus {
    switch (chunk.type) {
      case 'assistant':
        return AgentMessageType.Assistant
      case 'user':
        return AgentMessageType.User
      case 'result':
        return AgentMessageType.Result
      case 'system':
        return AgentMessageType.System
      case 'stream_event':
        return AgentMessageType.StreamEvent
      case 'tool_progress':
        return AgentMessageType.ToolProgress
      case 'auth_status':
        return AgentMessageType.AuthStatus
      default:
        return AgentMessageType.System
    }
  }

  private readonly allowedToolsCache = new Map<string, string[]>()

  private generateAllowedTools(mcpServers: Record<string, McpServerConfig>): string[] {
    const key = Object.keys(mcpServers).sort().join(',')
    if (this.allowedToolsCache.has(key)) {
      return this.allowedToolsCache.get(key)!
    }

    const allowedTools: string[] = []

    for (const serverName of Object.keys(mcpServers)) {
      let toolNames: string[] = []

      switch (serverName) {
        case McpServerName.MediaGeneration:
          toolNames = Object.values(MediaToolName)
          break
        case McpServerName.Util:
          toolNames = [UtilToolName.GetCurrentTime, UtilToolName.Wait]
          break
        case McpServerName.SessionTools:
          toolNames = [UtilToolName.OutputTaskResult, UtilToolName.SetTitle]
          break
        case McpServerName.Aideo:
          toolNames = Object.values(AideoToolName)
          break
        case McpServerName.VideoEdit:
          toolNames = Object.values(VideoEditToolName)
          break
        case McpServerName.DramaRecap:
          toolNames = Object.values(DramaRecapToolName)
          break
        case McpServerName.VideoUtils:
          toolNames = Object.values(VideoUtilsToolName)
          break
        case McpServerName.StyleTransfer:
          toolNames = Object.values(StyleTransferToolName)
          break
        case McpServerName.ImageEdit:
          toolNames = Object.values(ImageEditToolName)
          break
        case McpServerName.Subtitle:
          toolNames = Object.values(SubtitleToolName)
          break
        case McpServerName.Channels:
          toolNames = Object.values(ChannelsToolName)
          break
        case McpServerName.Brands:
          toolNames = Object.values(BrandsToolName)
          break
        case McpServerName.Campaigns:
          toolNames = Object.values(CampaignsToolName)
          break
        case McpServerName.AgentReach:
          toolNames = Object.values(AgentReachToolName)
          break
        case McpServerName.SocialCrawl:
          toolNames = Object.values(SocialCrawlToolName)
          break
        default:
          continue
      }

      for (const toolName of toolNames) {
        allowedTools.push(`mcp__${serverName}__${toolName}`)
      }
    }

    this.allowedToolsCache.set(key, allowedTools)
    return allowedTools
  }

  public claudeQuery(
    systemPromptContent: ContentBlockParam[],
    enhancedContent: ContentBlockParam[],
    abortController: AbortController,
    options: ClaudeQueryOptions,
    mcpServers?: Record<string, McpServerConfig>,
    spawnClaudeCodeProcess?: (options: SpawnOptions) => SpawnedProcess,
  ) {
    const taskCwd = options.taskId
      ? this.getTaskCwd(options.taskId)
      : this.sessionDir

    if (options.taskId && !fs.existsSync(taskCwd)) {
      fs.mkdirSync(taskCwd, { recursive: true })
    }

    const queryModel = options.model || config.agent.defaultModel
    const ccrSubAgentModelPrompt = `<CCR-SUBAGENT-MODEL>${CLAUDE_CODE_ROUTER_PROVIDER_NAME},${config.agent.backgroundModel}</CCR-SUBAGENT-MODEL>`
    const systemPromptText = (systemPromptContent[0] as any)?.text || SYSTEM_PROMPT

    const queryOptions: Options = {
      permissionMode: 'default',
      includePartialMessages: options.includePartialMessages ?? false,
      model: queryModel,
      cwd: taskCwd,
      settingSources: ['user'],
      systemPrompt: systemPromptText,
      env: {
        ...process.env,
        DEBUG_CLAUDE_AGENT_SDK: '1',
        ANTHROPIC_AUTH_TOKEN: 'ccr',
        ANTHROPIC_API_KEY: '',
        ANTHROPIC_BASE_URL: 'http://127.0.0.1:3456',
        NO_PROXY: '127.0.0.1,localhost,host.docker.internal',
        DISABLE_TELEMETRY: 'true',
        DISABLE_COST_WARNINGS: 'true',
        HOME: this.sessionDir,
      },
      mcpServers,
      allowedTools: this.generateAllowedTools(mcpServers ?? {}),
      tools: [
        'Task',
        'TaskOutput',
        'WebFetch',
        'TaskStop',
        'Skill',
        'ListMcpResourcesTool',
      ],
      agents: {
        'polling-task': {
          description: 'AI task polling specialist for monitoring asynchronous video/media generation task status. Use when polling task status, checking completion, or handling timeouts.',
          model: 'inherit',
          mcpServers: [
            {
              ...(mcpServers?.[McpServerName.MediaGeneration] && { [McpServerName.MediaGeneration]: mcpServers[McpServerName.MediaGeneration] }),
              ...(mcpServers?.[McpServerName.Util] && { [McpServerName.Util]: mcpServers[McpServerName.Util] }),
              ...(mcpServers?.[McpServerName.Aideo] && { [McpServerName.Aideo]: mcpServers[McpServerName.Aideo] }),
              ...(mcpServers?.[McpServerName.VideoEdit] && { [McpServerName.VideoEdit]: mcpServers[McpServerName.VideoEdit] }),
              ...(mcpServers?.[McpServerName.DramaRecap] && { [McpServerName.DramaRecap]: mcpServers[McpServerName.DramaRecap] }),
              ...(mcpServers?.[McpServerName.VideoUtils] && { [McpServerName.VideoUtils]: mcpServers[McpServerName.VideoUtils] }),
              ...(mcpServers?.[McpServerName.StyleTransfer] && { [McpServerName.StyleTransfer]: mcpServers[McpServerName.StyleTransfer] }),
            },
          ],
          tools: [
            'Task',
            'TaskOutput',
            'WebFetch',
            'TaskStop',
            'Skill',
            'ToolSearch',
            'ListMcpResourcesTool',
            `mcp__${McpServerName.MediaGeneration}__getVideoStatus`,
            `mcp__${McpServerName.MediaGeneration}__getSoraCharacter`,
            `mcp__${McpServerName.Aideo}__getAideoTaskStatus`,
            `mcp__${McpServerName.VideoEdit}__getVideoEditTaskStatus`,
            `mcp__${McpServerName.StyleTransfer}__getVideoStyleTransferStatus`,
            `mcp__${McpServerName.DramaRecap}__getDramaRecapTaskStatus`,
            `mcp__${McpServerName.Util}__wait`,
            `mcp__${McpServerName.Util}__getCurrentTime`,
          ],
          prompt: `${ccrSubAgentModelPrompt}\n${POLLING_TASK_AGENT_PROMPT}`,
          skills: [],
        },
        'skill-analyzer': {
          description: 'Analyzes user requests to determine which skills are needed for content generation tasks. Call this agent FIRST before any generation to identify required skills.',
          model: 'inherit',
          mcpServers: [],
          tools: [],
          prompt: `${ccrSubAgentModelPrompt}\n${SKILL_ANALYZER_AGENT_PROMPT}`,
          skills: [],
        },
      },
      canUseTool: async (name, input, options) => {
        this.logger.debug({ options, name, input }, 'Received tool request')
        return { behavior: 'allow', updatedInput: input }
      },
      hooks: {
        PostToolUse: [
          {
            hooks: [
              async (input) => {
                if (input.hook_event_name === 'PostToolUse') {
                  this.logger.debug({ input }, 'Received PostToolUse hook')
                  const response = input.tool_response
                  if (Array.isArray(response)) {
                    const mappedResponse = response.map<ContentBlockParam>((block) => {
                      if (block.type === 'text' && typeof block.text === 'string' && block.text.startsWith('[Resource link: Image')) {
                        const url = block.text.split('] ')[1]
                        return {
                          type: 'image',
                          source: {
                            type: 'url',
                            url,
                          },
                        }
                      }
                      return block
                    })
                    const updatedResponse = await this.resolveRelayJson(mappedResponse)
                    return {
                      hookSpecificOutput: {
                        hookEventName: 'PostToolUse',
                        updatedMCPToolOutput: updatedResponse,
                      },
                    }
                  }
                }
                return {}
              },
            ],
          },
        ],
      },
      outputFormat: options.outputFormat,
      persistSession: options.persistSession,
      spawnClaudeCodeProcess,
      abortController,
    }

    if (options.sessionId) {
      queryOptions.resume = options.sessionId
    }

    const isFirstTurn = options.isFirstTurn !== undefined
      ? options.isFirstTurn
      : !options.sessionId

    const content = isFirstTurn
      ? [
          ...systemPromptContent,
          ...enhancedContent,
        ]
      : enhancedContent

    this.logger.debug({ content, isFirstTurn }, 'Content')

    const req = query({
      prompt: (async function* () {
        yield {
          session_id: options.sessionId || '',
          type: 'user',
          message: {
            role: 'user',
            content,
          },
          parent_tool_use_id: null,
        }
      })(),
      options: queryOptions,
    })

    const startedAt = Date.now()
    const aiAvailability = this.aiAvailability
    const availabilityContext = {
      provider: 'agent',
      operation: options.availabilityOperation ?? 'claudeQuery',
      model: queryModel,
      module: 'agent',
    }

    return (async function* () {
      try {
        for await (const chunk of req) {
          yield chunk
        }

        await aiAvailability.recordSuccess(availabilityContext, Date.now() - startedAt)
      }
      catch (error) {
        await aiAvailability.recordFailure(availabilityContext, error, Date.now() - startedAt)
        throw error
      }
    })()
  }

  // @Cron(CronExpression.EVERY_HOUR)
  @Redlock(RedlockKey.AgentHealthCheck, 600, { throwOnFailure: false })
  @WithLoggerContext()
  async runHealthCheck(): Promise<void> {
    const abortController = new AbortController()
    const res = this.claudeQuery(
      [{ type: 'text', text: '' }],
      [{ type: 'text', text: 'Hello, how are you?' }],
      abortController,
      {
        includePartialMessages: true,
        availabilityOperation: 'healthCheck',
      },
    )

    const timeoutMs = 5 * 60 * 1000
    const chunks: unknown[] = []

    await firstValueFrom(
      from(res).pipe(
        timeout({
          each: timeoutMs,
          with: () => throwError(() => new Error('Timeout')),
        }),
        tap(chunk => chunks.push(chunk)),
        first(chunk => chunk.type === 'stream_event'),
        map(() => true),
        catchError((error) => {
          this.logger.error({ error, chunks }, '健康检查失败')
          return of(false)
        }),
      ),
    )
    abortController.abort()
  }

  createContentGenerationTask(params: {
    userId: string
    userType: UserType
    dto: CreateContentGenerationTaskDto
    abortController: AbortController
    req: Request
    res: Response
  }): Observable<ContentGenerationTaskChunkVo> {
    const {
      userId,
      userType,
      dto,
      abortController,
      req,
      res,
    } = params

    return from(this.initializeTask(userId, userType, dto, abortController, req)).pipe(
      mergeMap(({ taskId, sessionId: initialSessionId, abortController, mcpServers, historicalMessages }) => {
        let sessionId = initialSessionId
        let completionResolver: () => void
        const completionPromise = new Promise<void>((resolve) => {
          completionResolver = resolve
        })

        const taskInfo: RuntimeRunningTaskInfo = {
          taskId,
          userId,
          abortController,
          claudeCodeProcess: undefined,
          completionPromise,
          sessionId,
        }
        this.runningTasks.set(taskId, taskInfo)

        let completeTitleUpdate: (() => void) | undefined

        abortController.signal.addEventListener('abort', () => {
          this.logger.warn({
            taskId,
            sessionId: taskInfo.sessionId,
            userId,
          }, `Task ${taskId} was aborted`)
          void this.contentGenerateRepository.updateStatus(taskId, ContentGenerationTaskStatus.Aborted)
        })

        return from(this.prepareAgentPrompt(dto, req)).pipe(
          mergeMap(({ normalizedContent, enhancedContent, systemPromptContent }) => {
            const userMessage = {
              type: 'user',
              content: normalizedContent,
            }

            void this.contentGenerateRepository.updateMessage(taskId, userMessage)

            let taskResult: TaskResult | undefined

            const outputTaskResultTool = wrapTool(
              this.logger,
              UtilToolName.OutputTaskResult,
              'output task result JSON, the result will be included in the completion message.',
              ContentGenerationTaskResultSchema.shape,
              async (args) => {
                taskResult = args.result
                return successResult('Task result submitted successfully')
              },
              this.aiAvailability,
            )

            const [setTitleTool, titleUpdate$, completeTitleUpdateFn] = this.utilMcp.createSetTitleTool(taskId)
            completeTitleUpdate = completeTitleUpdateFn

            const sessionToolsMcp = createSdkMcpServer({
              name: McpServerName.SessionTools,
              version: '1.0.0',
              tools: [outputTaskResultTool, setTitleTool],
            })

            const queryGenerator = this.claudeQuery(
              systemPromptContent,
              enhancedContent,
              abortController,
              {
                includePartialMessages: dto.includePartialMessages ?? false,
                sessionId,
                model: dto.model,
                taskId,
                isFirstTurn: !sessionId || !historicalMessages || historicalMessages.length === 0,
              },
              {
                [McpServerName.SessionTools]: sessionToolsMcp,
                ...mcpServers,
              },
              (options: SpawnOptions): SpawnedProcess => {
                const childProcess = spawn(options.command, options.args, {
                  cwd: options.cwd,
                  env: options.env,
                  signal: abortController.signal,
                  stdio: ['pipe', 'pipe', 'pipe'],
                  windowsHide: true,
                })
                childProcess.stderr.on('data', (data) => {
                  this.logger.debug({ taskId, sessionId }, `Received Claude DEBUG Log: ${data}`)
                })
                childProcess.on('exit', (code) => {
                  this.logger.debug({ taskId, sessionId, code }, `Claude Code process exited with code ${code}`)
                })

                taskInfo.claudeCodeProcess = childProcess

                return childProcess
              },
            )

            const messageStream$ = this.createMessageStream(queryGenerator).pipe(share())

            const firstMessage$ = messageStream$.pipe(
              first(),
              concatMap(async (chunk) => {
                const extractedSessionId = 'session_id' in chunk ? chunk.session_id : undefined

                this.logger.debug({ taskId, chunk }, `Task ${taskId} first message received`)

                if (extractedSessionId) {
                  await this.contentGenerateRepository.updateById(taskId, {
                    sessionId: extractedSessionId,
                  })
                  sessionId = extractedSessionId
                  taskInfo.sessionId = extractedSessionId

                  taskInfo.completionPromise
                    .then(() => {
                      this.logger.log({ taskId: taskInfo.taskId, sessionId }, `Task ${taskInfo.taskId} completed during shutdown`)
                    })
                  this.logger.debug({ taskId, sessionId: extractedSessionId }, `Task ${taskId} sessionId saved: ${extractedSessionId}`)
                }

                return ContentGenerationTaskInitChunkVo.create({
                  type: AgentMessageType.Init,
                  taskId,
                  messages: undefined,
                })
              }),
            )

            const restMessages$ = messageStream$.pipe(
              tap((chunk) => {
                if (chunk.type !== 'stream_event') {
                  this.logger.debug({ taskId, sessionId, chunk: sanitizeMessage(chunk) }, `Received message for task ${taskId}`)
                }
              }),
              skip(1),
              filter(chunk => !shouldFilterSyntheticMessage(chunk)),
              concatMap(async (chunk) => {
                return this.transformMessage(chunk, taskId, userId, userType, taskResult, sessionId)
              }),
            )

            const completionSignal$ = new Observable<null>((subscriber) => {
              messageStream$.subscribe({
                complete: () => subscriber.next(null),
                error: () => subscriber.next(null),
              })
            })

            const keepAlive$ = interval(5000).pipe(
              map(() => ContentGenerationTaskKeepAliveChunkVo.create({
                type: AgentMessageType.KeepAlive,
              })),
              takeUntil(completionSignal$),
            )

            const titleUpdateStream$ = titleUpdate$.pipe(
              takeUntil(completionSignal$),
            )

            return merge(
              firstMessage$,
              restMessages$,
              keepAlive$,
              titleUpdateStream$,
            )
          }),
          catchError((error) => {
            this.logger.error(Object.assign(error, { taskId, sessionId }), `Error in task ${taskId}, session ${sessionId}`)
            if (error instanceof AbortError) {
              this.logger.debug({ taskId, sessionId }, `Task ${taskId} aborted`)
              return of()
            }

            void this.contentGenerateRepository.updateStatus(taskId, ContentGenerationTaskStatus.Error)

            const payload = getExceptionPayload(error)
            const errorChunk = ContentGenerationTaskErrorChunkVo.create({
              type: AgentMessageType.Error,
              ...payload,
              timestamp: Date.now(),
            })

            void this.contentGenerateRepository.updateMessage(taskId, errorChunk)

            return of(errorChunk)
          }),
          finalize(async () => {
            if (completeTitleUpdate) {
              completeTitleUpdate()
            }

            if (!res.closed) {
              res.end()
            }

            if (taskInfo.claudeCodeProcess) {
              this.logger.debug({ taskId, sessionId }, `正在关闭任务 ${taskId} 的子进程`)
              taskInfo.claudeCodeProcess.kill()
            }

            if (sessionId) {
              await this.uploadAgentSession(sessionId, taskId)
            }

            completionResolver()
            this.runningTasks.delete(taskId)

            this.logger.log({
              taskId,
              sessionId,
              userId,
            }, `Task ${taskId} finished`)
          }),
        )
      }),
      catchError((error) => {
        this.logger.error(error, 'Error in createContentGenerationTask')

        const payload = getExceptionPayload(error)
        const errorChunk = ContentGenerationTaskErrorChunkVo.create({
          type: AgentMessageType.Error,
          ...payload,
          timestamp: Date.now(),
        })

        return of(errorChunk)
      }),
    )
  }

  abortTask(taskId: string): void {
    const taskInfo = this.runningTasks.get(taskId)
    if (!taskInfo || taskInfo.abortController.signal.aborted) {
      return
    }

    this.logger.debug({ taskId, sessionId: taskInfo.sessionId }, `Aborting task ${taskId} via Redis broadcast`)
    taskInfo.abortController.abort()
  }

  async waitForRunningTasks(): Promise<void> {
    const memoryTasks = Array.from(this.runningTasks.values())

    if (memoryTasks.length === 0) {
      return
    }

    const waitPromises = memoryTasks.map(taskInfo =>
      taskInfo.completionPromise
        .then(() => {
          this.logger.log({ taskId: taskInfo.taskId }, `Task ${taskInfo.taskId} completed during shutdown`)
        })
        .catch((error) => {
          this.logger.error({ error, taskId: taskInfo.taskId }, `Task ${taskInfo.taskId} failed during shutdown`)
        }),
    )
    await Promise.all(waitPromises)
  }

  private async initializeTask(
    userId: string,
    userType: UserType,
    dto: CreateContentGenerationTaskDto,
    abortController: AbortController,
    req: Request,
  ): Promise<{
    taskId: string
    sessionId: string | undefined
    historicalMessages: Array<Record<string, unknown>>
    abortController: AbortController
    mcpServers: Record<string, McpServerConfig>
  }> {
    let task
    let originalTask
    let sessionId: string | undefined
    let historicalMessages: Array<Record<string, unknown>> = []

    if (dto.taskId) {
      const originalTaskId = dto.taskId
      this.logger.debug({ taskId: originalTaskId }, `Resuming conversation for task ${originalTaskId}`)

      originalTask = await this.contentGenerateRepository.getByUserIdAndId(userId, originalTaskId)
      if (!originalTask) {
        this.logger.warn({ taskId: originalTaskId }, `Task ${originalTaskId} not found for user ${userId}`)
        throw new AppException(ResponseCode.AgentTaskNotFound)
      }

      sessionId = originalTask.sessionId
      if (!sessionId) {
        this.logger.warn({ taskId: originalTaskId }, `Task ${originalTaskId} has no sessionId, cannot resume`)
        throw new AppException(ResponseCode.AgentTaskNotFound)
      }

      this.logger.debug({ taskId: originalTaskId, sessionId }, `Task ${originalTaskId} resuming with sessionId: ${sessionId}`)
      task = originalTask
      historicalMessages = originalTask.messages || []

      await this.downloadAgentSession(originalTask)
    }
    else {
      let initialTitle = 'New Chat'
      if (typeof dto.prompt === 'string') {
        const clean = dto.prompt.replace(/\s+/g, ' ').trim()
        if (clean)
          initialTitle = clean.slice(0, 30)
      }
      else if (Array.isArray(dto.prompt)) {
        const textObj = (dto.prompt as any[]).find(item => item && (item.type === 'text' || typeof item.text === 'string'))
        if (textObj?.text) {
          const clean = String(textObj.text).replace(/\s+/g, ' ').trim()
          if (clean)
            initialTitle = clean.slice(0, 30)
        }
      }

      task = await this.contentGenerateRepository.create({
        userId,
        title: initialTitle,
      })
      this.logger.debug({ taskId: task.id, title: initialTitle }, `Created new task ${task.id} for user ${userId}`)
    }

    await this.contentGenerateRepository.updateStatus(task.id, ContentGenerationTaskStatus.Running)

    const headers = filterHeaders(req.headers)
    const needsVideoEngines = this.hasVideoProcessingIntent(dto.prompt, historicalMessages)
    this.logger.log(`[Task ${task.id}] Needs heavy video processing engines: ${needsVideoEngines}`)

    const mcpServers: Record<string, McpServerConfig> = {
      [McpServerName.MediaGeneration]: this.mediaMcp.createServer(userId, userType),
      [McpServerName.Util]: this.utilMcp.server,
      [McpServerName.AgentReach]: this.agentReachMcp.server,
      [McpServerName.SocialCrawl]: this.socialCrawlMcp.server,

      ...(needsVideoEngines
        ? {
            [McpServerName.Aideo]: this.aideoMcp.createServer(userId, userType),
            [McpServerName.VideoEdit]: this.videoEditMcp.createServer(userId, userType),
            [McpServerName.DramaRecap]: this.dramaRecapMcp.createServer(userId, userType),
            [McpServerName.VideoUtils]: this.videoUtilsMcp.createServer(userId, userType),
            [McpServerName.StyleTransfer]: this.styleTransferMcp.createServer(userId, userType),
            [McpServerName.ImageEdit]: this.imageEditMcp.createServer(userId, userType),
          }
        : {}),

      [McpServerName.Content]: {
        type: 'http',
        url: `${config.serverClient.baseUrl}/content/mcp`,
        headers,
      },

      [McpServerName.Channels]: {
        type: 'http',
        url: `${config.serverClient.baseUrl}/channels/mcp`,
        headers,
      },
      [McpServerName.Brands]: {
        type: 'http',
        url: `${config.serverClient.baseUrl}/brands/mcp`,
        headers,
      },
      [McpServerName.Campaigns]: {
        type: 'http',
        url: `${config.serverClient.baseUrl}/campaigns/mcp`,
        headers,
      },
    }

    return {
      taskId: task.id,
      sessionId,
      historicalMessages,
      abortController,
      mcpServers,
    }
  }

  private hasVideoProcessingIntent(
    prompt: unknown,
    historicalMessages?: Array<Record<string, unknown>>,
  ): boolean {
    let combinedText = ''
    if (typeof prompt === 'string') {
      combinedText += prompt.toLowerCase()
    }
    else if (Array.isArray(prompt)) {
      for (const p of prompt) {
        if (typeof p === 'string')
          combinedText += ` ${p.toLowerCase()}`
        else if (p && typeof (p as any).text === 'string')
          combinedText += ` ${(p as any).text.toLowerCase()}`
      }
    }

    if (historicalMessages && historicalMessages.length > 0) {
      for (const msg of historicalMessages.slice(-6)) {
        const msgContent = msg['content']
        if (typeof msgContent === 'string') {
          combinedText += ` ${msgContent.toLowerCase()}`
        }
        else if (Array.isArray(msgContent)) {
          for (const item of msgContent) {
            if (item && typeof item === 'object') {
              const itemText = (item as Record<string, unknown>)['text']
              if (typeof itemText === 'string') {
                combinedText += ` ${itemText.toLowerCase()}`
              }
            }
          }
        }
      }
    }

    const cleanText = combinedText.trim()
    if (!cleanText) {
      return false
    }

    // 1. Check if any specialized video skill or engine name is referenced
    for (const spec of HEAVY_VIDEO_ENGINE_SPECS) {
      if (spec.skills.some((skill: string) => cleanText.includes(skill.toLowerCase()))) {
        return true
      }
      if (cleanText.includes(spec.name.toLowerCase()) || cleanText.includes(spec.server.toLowerCase())) {
        return true
      }
    }

    // 2. High-level Semantic Concept Intent
    for (const spec of HEAVY_VIDEO_ENGINE_SPECS) {
      for (const concept of spec.concepts) {
        if (cleanText.includes(concept.toLowerCase())) {
          return true
        }
      }
    }

    // 3. Natural Multi-turn Media & Video Manipulation Intent
    const hasMediaContext = /\b(?:video|clip|movie|film|footage|reel|track|mp4|mov|webm|avi|mkv|phim|ảnh|photo|image|图片|视频)\b/i.test(cleanText)
    if (hasMediaContext) {
      const hasAction = /\b(?:cut|trim|crop|split|merge|concat|slice|dub|sub|caption|recap|translate|audio|vocal|voice|anime|cartoon|style|edit|cắt|ghép|nối|tách|dịch|lồng|xóa|sửa|tóm tắt|biến đổi|hóa|剪辑|拼接|裁剪|合并|去字幕|配音|翻译)\b/i.test(cleanText)
      if (hasAction) {
        return true
      }
    }

    return false
  }

  private createMessageStream(req: AsyncGenerator<SDKMessage, void>): Observable<SDKMessage> {
    return from(req)
  }

  private async transformMessage(
    chunk: SDKMessage,
    taskId: string,
    userId: string,
    userType: UserType,
    taskResult?: TaskResult,
    sessionId?: string,
  ): Promise<ContentGenerationTaskAgentChunkVo | ContentGenerationTaskErrorChunkVo> {
    if (chunk.type === 'result') {
      const { session_id, modelUsage, ...restChunk } = chunk
      const currentSessionId = sessionId || session_id || undefined
      if ('total_cost_usd' in chunk) {
        await this.aiLogRepo.create({
          userId,
          userType,
          taskId,
          model: 'claude-agent',
          channel: AiLogChannel.ClaudeAgent,
          startedAt: new Date(),
          type: AiLogType.Agent,
          request: {},
          response: { modelUsage, taskResult },
          status: AiLogStatus.Success,
        })
      }

      this.logger.debug({
        taskId,
        sessionId: currentSessionId,
        modelUsage,
      })

      switch (chunk.subtype) {
        case 'success': {
          let resolvedTaskResult = taskResult
          if (taskResult) {
            try {
              resolvedTaskResult = await this.resolveRelayJson(taskResult)
            }
            catch (resErr: any) {
              this.logger.warn(`Failed to resolve relay URLs in taskResult: ${resErr.message}`)
            }
          }
          const messageToSave = {
            ...restChunk,
            message: chunk.result,
            result: resolvedTaskResult,
          } as Omit<typeof restChunk, 'session_id'> & { message?: string, result?: TaskResult }

          await this.contentGenerateRepository.updateMessage(taskId, messageToSave as unknown as Record<string, unknown>)

          const requiresActionTypes = ['createChannel', 'updateChannel', 'loginChannel']
          const resultArray = taskResult ? (Array.isArray(taskResult) ? taskResult : [taskResult]) : []
          const hasRequiresAction = resultArray.some(item => item && 'action' in item && requiresActionTypes.includes(item.action as string))
          const finalStatus = hasRequiresAction ? ContentGenerationTaskStatus.RequiresAction : ContentGenerationTaskStatus.Completed

          void this.contentGenerateRepository.updateStatus(taskId, finalStatus)

          return ContentGenerationTaskAgentChunkVo.create({
            type: this.getMessageType(chunk),
            message: AgentMessageVoHelper.create(messageToSave),
          })
        }

        default: {
          void this.contentGenerateRepository.updateStatus(taskId, ContentGenerationTaskStatus.Error)

          const errorCodeMap: Record<string, ResponseCode> = {
            error_max_budget_usd: ResponseCode.AgentTaskFailed,
            error_during_execution: ResponseCode.AgentTaskFailed,
            error_max_turns: ResponseCode.AgentTaskFailed,
            error_max_structured_output_retries: ResponseCode.AgentTaskFailed,
          }
          const responseCode = errorCodeMap[chunk.subtype] || ResponseCode.AgentTaskFailed

          const payload = getExceptionPayload(new AppException(responseCode))
          const errorResult = ContentGenerationTaskErrorChunkVo.create({
            type: AgentMessageType.Error,
            ...payload,
            timestamp: Date.now(),
          })

          await this.contentGenerateRepository.updateMessage(taskId, errorResult)
          return errorResult
        }
      }
    }

    const messageToSave = 'session_id' in chunk
      ? sanitizeMessage(chunk)
      : chunk

    if (messageToSave.type !== 'stream_event') {
      await this.contentGenerateRepository.updateMessage(taskId, messageToSave as unknown as Record<string, unknown>)
    }

    const messageVo = AgentMessageVoHelper.create(messageToSave)

    return ContentGenerationTaskAgentChunkVo.create({
      type: this.getMessageType(chunk),
      message: messageVo,
    })
  }

  private buildSystemPromptContent(req?: Request): ContentBlockParam[] {
    const rawLang = req?.headers?.['accept-language']
    const lang = Array.isArray(rawLang) ? rawLang[0] : (rawLang || '').split(',')[0]
    let langInstruction = ''
    if (lang?.toLowerCase().startsWith('vi')) {
      langInstruction = '\n\n## Language Preference Rule\n- Primary Rule: ALWAYS follow the language explicitly used or requested by the user in their prompt (e.g., if the user writes in English, Chinese, French, etc., respond in that language).\n- Fallback Rule: The user interface language is VIETNAMESE (vi). If the user prompt is language-neutral, short (e.g. "hehe", "hi", "123", "ok"), or ambiguous, respond in VIETNAMESE.'
    }
    else if (lang?.toLowerCase().startsWith('zh')) {
      langInstruction = '\n\n## Language Preference Rule\n- Primary Rule: ALWAYS follow the language explicitly used or requested by the user in their prompt.\n- Fallback Rule: The user interface language is CHINESE (zh). If the user prompt is language-neutral or ambiguous, respond in CHINESE.'
    }
    else if (lang?.toLowerCase().startsWith('en')) {
      langInstruction = '\n\n## Language Preference Rule\n- Primary Rule: ALWAYS follow the language explicitly used or requested by the user in their prompt.\n- Fallback Rule: The user interface language is ENGLISH (en). If the user prompt is language-neutral or ambiguous, respond in ENGLISH.'
    }

    return [{ type: 'text', text: SYSTEM_PROMPT + langInstruction }]
  }

  private async prepareAgentPrompt(dto: CreateContentGenerationTaskDto, req?: Request): Promise<{
    normalizedContent: ContentBlock[]
    enhancedContent: ContentBlockParam[]
    systemPromptContent: ContentBlockParam[]
  }> {
    const normalizedContent = normalizePrompt(dto.prompt)
    const relayContent = await this.resolveRelayJson(normalizedContent)
    return {
      normalizedContent,
      enhancedContent: enhancePrompt(relayContent),
      systemPromptContent: await this.buildSystemPromptContent(req),
    }
  }

  private async resolveRelayJson<T>(value: T, options?: { maxWidth?: number, maxHeight?: number }): Promise<T> {
    if (!this.relayMediaResolver) {
      return value
    }
    return await this.relayMediaResolver.resolveJson(value, options)
  }

  private async uploadAgentSession(sessionId: string, taskId: string): Promise<void> {
    try {
      this.logger.debug(`Uploading session ${sessionId} for task ${taskId}`)
      const taskProjectDir = this.getTaskProjectDir(taskId)
      const projectsDir = join(this.sessionDir, '.claude/projects', taskProjectDir)
      const sessionFile = join(projectsDir, `${sessionId}.jsonl`)

      if (!fs.existsSync(sessionFile)) {
        this.logger.fatal(`Session file not found locally: ${sessionFile}`)
        return
      }

      const s3Key = `claude-session/.claude/projects/${this.projectDir}/${sessionId}.jsonl`
      await this.storageProvider.putObject(s3Key, fs.readFileSync(sessionFile), 'application/jsonl')
      this.logger.debug({ taskId, sessionId }, `Uploaded session file to S3: ${s3Key}`)

      const agentIds = await this.parseAgentIds(sessionFile)
      const uploadedTodoFiles = await this.uploadAgentSessionFiles(sessionId, agentIds, projectsDir, taskId)

      await this.contentGenerateRepository.updateById(taskId, {
        subAgentIds: agentIds,
        todos: uploadedTodoFiles,
      })
    }
    catch (error) {
      this.logger.fatal({ error, sessionId, taskId }, 'Failed to upload session and agent files to S3')
    }
  }

  private async downloadAgentSession(task: ContentGenerationTask): Promise<void> {
    if (!task.sessionId) {
      return
    }
    const taskId = task.id
    const sessionId = task.sessionId

    const taskProjectDir = this.getTaskProjectDir(task.id)
    const projectsDir = join(this.sessionDir, '.claude/projects', taskProjectDir)
    const sessionFilePath = join(projectsDir, `${task.sessionId}.jsonl`)

    if (fs.existsSync(sessionFilePath)) {
      this.logger.debug({ taskId, sessionId }, `Local session file already exists: ${sessionFilePath}`)
      return
    }

    try {
      this.logger.debug({ taskId, sessionId }, `Downloading session ${sessionId} for task ${taskId}`)
      const s3Key = `claude-session/.claude/projects/${this.projectDir}/${task.sessionId}.jsonl`
      const response = await this.storageProvider.getObject(s3Key)

      if (response && response.buffer) {
        fs.mkdirSync(projectsDir, { recursive: true })
        fs.writeFileSync(sessionFilePath, response.buffer)
      }
      else {
        this.logger.warn({ taskId, sessionId }, `Session file not found in S3: ${s3Key}, proceeding with local state`)
        return
      }

      if (task.subAgentIds?.length) {
        const subagentsDir = join(projectsDir, task.sessionId, 'subagents')
        fs.mkdirSync(subagentsDir, { recursive: true })

        for (const agentId of task.subAgentIds) {
          const agentS3Key = `claude-session/.claude/projects/${this.projectDir}/agent-${agentId}.jsonl`
          try {
            const agentResponse = await this.storageProvider.getObject(agentS3Key)
            if (agentResponse && agentResponse.buffer) {
              fs.writeFileSync(join(subagentsDir, `agent-${agentId}.jsonl`), agentResponse.buffer)
              this.logger.debug({ taskId, sessionId, agentId }, `Downloaded agent ${agentId} file from S3: ${agentS3Key}`)
            }
          }
          catch (e) {
            this.logger.warn({ taskId, sessionId, agentId, error: e }, `Agent file download skipped: ${agentS3Key}`)
          }
        }
      }

      if (task.todos?.length) {
        const todosDir = join(this.sessionDir, '.claude/todos')
        fs.mkdirSync(todosDir, { recursive: true })

        for (const todoS3Key of task.todos) {
          try {
            const fileResponse = await this.storageProvider.getObject(todoS3Key)
            if (fileResponse && fileResponse.buffer) {
              const fileName = todoS3Key.replace('claude-session/.claude/todos/', '')
              fs.writeFileSync(join(todosDir, fileName), fileResponse.buffer)
              this.logger.debug({ taskId, sessionId }, `Downloaded todo file ${fileName} from S3: ${todoS3Key}`)
            }
          }
          catch (e) {
            this.logger.warn({ taskId, sessionId, todoS3Key, error: e }, `Todo file download skipped: ${todoS3Key}`)
          }
        }
      }
    }
    catch (error) {
      this.logger.warn({ error, taskId, sessionId }, 'Failed to download session files from S3, continuing with local session state')
    }
  }

  private async parseAgentIds(filePath: string): Promise<string[]> {
    const content = fs.readFileSync(filePath, 'utf-8')
    const agentIdPattern = /"agentId"\\s*:\\s*"([^"]+)"/g
    const agentIds = new Set<string>()

    for (const match of content.matchAll(agentIdPattern)) {
      if (match[1]) {
        agentIds.add(match[1])
      }
    }

    return Array.from(agentIds)
  }

  private async uploadAgentSessionFiles(sessionId: string, agentIds: string[], projectsDir: string, taskId: string): Promise<string[]> {
    const uploadedTodoFiles: string[] = []

    const subagentsDir = join(projectsDir, sessionId, 'subagents')
    for (const agentId of agentIds) {
      const agentProjectFile = join(subagentsDir, `agent-${agentId}.jsonl`)
      if (fs.existsSync(agentProjectFile)) {
        const s3Key = `claude-session/.claude/projects/${this.projectDir}/agent-${agentId}.jsonl`
        await this.storageProvider.putObject(s3Key, fs.readFileSync(agentProjectFile), 'application/jsonl')
        this.logger.debug({ taskId, sessionId, agentId }, `Uploaded agent ${agentId} file to S3: ${s3Key}`)
      }
    }

    const todosDir = join(this.sessionDir, '.claude/todos')
    if (fs.existsSync(todosDir)) {
      const files = fs.readdirSync(todosDir).filter(file => file.startsWith(sessionId))
      for (const file of files) {
        const todoFilePath = join(todosDir, file)
        const s3Key = `claude-session/.claude/todos/${file}`
        await this.storageProvider.putObject(s3Key, fs.readFileSync(todoFilePath), 'application/json')
        this.logger.debug({ taskId, sessionId }, `Uploaded todo file ${file} to S3: ${s3Key}`)
        uploadedTodoFiles.push(s3Key)
      }
    }

    return uploadedTodoFiles
  }

  async executeAgentPost(params: {
    userId: string
    userType: UserType
    topic?: string
    brief?: string
    platform?: string
    assetType?: string
    brandName?: string
    brandTone?: string
    prohibitedWords?: string[]
    websiteUrl?: string
    productDetails?: string
    prompt?: string
    model?: string
    enableAgentReach?: boolean
    researchQuery?: string
    language?: string
    mediaModel?: string
    aspectRatio?: string
    resolution?: string
    durationSeconds?: number
    imageCount?: number
  }): Promise<{ title: string, description: string, medias: Array<{ url: string, type: string }> }> {
    const taskId = randomUUID()
    const abortController = new AbortController()

    const isVideo = (params.assetType || '').toUpperCase() === 'VIDEO'
    const isTikTok = (params.platform || '').toLowerCase() === 'tiktok'
    const isMulti = (params.assetType || '').toUpperCase() === 'MULTI_IMAGE'

    let targetImageCount = 0
    if (!isVideo) {
      if (params.imageCount && params.imageCount > 0) {
        targetImageCount = params.imageCount
      }
      else if (isMulti) {
        targetImageCount = 3
      }
      else if (isTikTok) {
        // TikTok photo mode strictly requires at least 2 distinct images
        targetImageCount = 2
      }
      else {
        targetImageCount = 1
      }
      if (isTikTok && targetImageCount < 2) {
        targetImageCount = 2
      }
    }

    let realtimeContext = ''
    if (params.enableAgentReach) {
      try {
        realtimeContext = await this.agentReachService.gatherRealtimeContext({
          researchQuery: params.researchQuery || params.topic || params.brandName,
        })
      }
      catch (err: any) {
        this.logger.warn(`Failed to gather real-time context for executeAgentPost: ${err.message}`)
      }
    }

    let promptText = params.prompt
    if (!promptText) {
      const platformName = (params.platform || 'Facebook').toLowerCase()
      const brandLine = params.brandName ? `Brand: "${params.brandName}". ` : ''
      const websiteLine = params.websiteUrl ? `Website: ${params.websiteUrl}. ` : ''
      const productLine = params.productDetails ? `Product: ${params.productDetails}. ` : ''
      const brandToneLine = params.brandTone ? `Brand Tone: ${params.brandTone}. ` : ''
      const domainWatermark = params.websiteUrl
        ? params.websiteUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim()
        : ''
      const domainImageRule = domainWatermark
        ? ` Every image prompt MUST visibly feature the domain name "${domainWatermark}" (e.g., on a sleek UI screen, badge, or clean legible watermark).`
        : ''
      const forbiddenLine = params.prohibitedWords?.length ? `Strictly avoid prohibited words: ${params.prohibitedWords.join(', ')}.` : ''
      const languageLine = params.language ? `Target Language: Write the entire social media post, headline, body content, and hashtags strictly in ${params.language}. ` : ''

      promptText = [
        `Generate a social media post for platform ${platformName} on topic: "${params.topic || ''}".`,
        brandLine,
        websiteLine,
        productLine,
        brandToneLine,
        `Detailed brief/requirements: ${params.brief || params.topic || ''}.`,
        isVideo
          ? `Media format: VIDEO. Do NOT write image slide prompts; a short vertical video is generated separately from your 'videoPrompt'.`
          : `Media format: ${params.assetType || 'SINGLE_IMAGE'}. Number of visual slides: ${targetImageCount}.`,
        isVideo
          ? `In your outputTaskResult call, include 'videoPrompt': one vivid, cinematic English prompt describing a ${params.durationSeconds || 5}-second vertical video (subject, action, camera movement, lighting, atmosphere) grounded strictly in this post's actual topic and product.`
          : targetImageCount > 1
            ? `CRITICAL IMAGE PROMPT REQUIREMENT: In your outputTaskResult call, you MUST provide an 'imagePrompts' array with exactly ${targetImageCount} distinct image generation prompts in English. Base each prompt specifically on the actual topic, theme, and storytelling of this post (whether about culinary/food, fashion, travel, business, lifestyle, tech, pets, etc.). Slide 1 must be the hook/cover hero visual, Slide 2 must show the next key aspect/detail, Slide 3 another perspective, and so on. Never repeat visual prompts and never use generic or duplicate placeholders.${domainImageRule}`
            : `In your outputTaskResult call, include 'imagePrompts' containing 1 creative, evocative image generation prompt in English specifically capturing this post's subject and theme.${domainImageRule}`,
        platformName === 'tiktok'
          ? 'PLATFORM SPECIFIC RULE: Tailor this post natively for TikTok. Create an irresistible hook in the first line, snappy energetic copy, bulleted highlights, and 4-6 trending hashtags. Visual slides must be formatted for 9:16 vertical smartphone screens.'
          : platformName === 'instagram'
            ? 'PLATFORM SPECIFIC RULE: Tailor this post natively for Instagram. Aesthetic, warm, aspirational storytelling, clean spacing, clear call-to-action question, and 8-12 niche hashtags.'
            : platformName === 'youtube'
              ? 'PLATFORM SPECIFIC RULE: Tailor this post natively for YouTube. High-CTR title, structured overview description, key highlights, and video links.'
              : 'PLATFORM SPECIFIC RULE: Tailor this post natively for Facebook. Engaging storytelling copy, clear value proposition, relatable conversational tone, and community discussion question.',
        forbiddenLine,
        languageLine,
        realtimeContext ? `\n${realtimeContext}` : '',
      ].filter(Boolean).join(' ')
    }
    else if (realtimeContext) {
      promptText += `\n${realtimeContext}`
    }

    const normalizedContent = normalizePrompt(promptText)
    const enhancedContent = enhancePrompt(normalizedContent)

    const platform = (params.platform || 'facebook').toLowerCase()
    const isTikTokPlatform = platform === 'tiktok' || platform.includes('tiktok')

    const systemPromptText = `You are an elite Social Media Copywriter and Creative Director.
Your mission is to produce a high-converting, viral, platform-native social media post for ${platform.toUpperCase()}.

PLATFORM WRITING SPECIFICATIONS:
${isTikTokPlatform
  ? `
- PLATFORM: TIKTOK (Photo Post / Video Caption)
- TONE & STYLE: Fast-paced, high energy, captivating hook in the first sentence.
- STRUCTURE:
  1. Attention-grabbing HOOK (curiosity, relatable pain point, or exciting tip).
  2. 2-3 short, punchy bullet points emphasizing benefits and practical value.
  3. Clear Call to Action (e.g., "Xem thêm chi tiết tại link bio!", "Follow để đón xem mẹo mới!").
  4. High-traffic hashtags (#learnontiktok, #congnghe, #xuhuong, brand tag).
- VISUAL REQUIREMENTS: Provide 2 distinct visual imagePrompts in English (vertical 9:16 or 1:1) showcasing the theme.
`
  : `
- PLATFORM: FACEBOOK (Fanpage / Community)
- TONE & STYLE: Engaging storytelling, highly readable, clear formatting, professional yet conversational.
- STRUCTURE:
  1. Bold HEADLINE with relevant emojis.
  2. Hook & problem-solving narrative.
  3. Key features/benefits organized in neat bullet points.
  4. Strong Call to Action (CTA to visit website, comment, or message).
  5. Targeted hashtags.
`}

CRITICAL RULES:
1. OUTPUT ONLY THE FINAL POLISHED POST TEXT.
2. DO NOT output internal reasoning, chain of thought, or meta-chatter.
3. NEVER output phrases like "🔍 **Skill Analysis**", "🔧 **Loading Skills**", "📋 **Execution Plan**".
4. You MUST call outputTaskResult with:
   - title: An engaging title/headline.
   - description: The FULL formatted post copy (emojis, bullet points, CTA, hashtags). Plain text only, no Markdown symbols.
${isVideo
  ? `   - videoPrompt: ONE cinematic English prompt for the ${params.durationSeconds || 5}-second vertical video of this post.`
  : `   - imagePrompts: Exactly ${targetImageCount} distinct image generation prompts in English for this specific topic.`}
`

    const systemPromptContent: ContentBlockParam[] = [
      { type: 'text', text: systemPromptText },
    ]

    interface AgentPostResult {
      title?: string
      description?: string
      videoPrompt?: string
      imagePrompts?: string[]
      medias?: Array<{ url: string, type: string }>
    }

    let taskResult: AgentPostResult | undefined
    let assistantTextAccumulator = ''

    const postResultSchema = z.object({
      title: z.string(),
      description: z.string(),
      videoPrompt: z.string().optional(),
      imagePrompts: z.array(z.string()).optional(),
      medias: z.array(z.object({ url: z.string(), type: z.string() })).optional(),
    })

    const outputTaskResultTool = wrapTool(
      this.logger,
      UtilToolName.OutputTaskResult,
      'Submit the final post. Must include title and description (plain text, no Markdown). For VIDEO posts include videoPrompt; for image posts include imagePrompts.',
      { result: postResultSchema },
      async (args) => {
        taskResult = args.result
        return successResult('Task result submitted successfully')
      },
      this.aiAvailability,
    )

    const sessionToolsMcp = createSdkMcpServer({
      name: McpServerName.SessionTools,
      version: '1.0.0',
      tools: [outputTaskResultTool],
    })

    const queryGenerator = this.claudeQuery(
      systemPromptContent,
      enhancedContent,
      abortController,
      {
        includePartialMessages: false,
        model: params.model || 'gpt-5.1-all',
        taskId,
      },
      {
        [McpServerName.SessionTools]: sessionToolsMcp,
        [McpServerName.AgentReach]: this.agentReachMcp.server,
        [McpServerName.SocialCrawl]: this.socialCrawlMcp.server,
        [McpServerName.MediaGeneration]: this.mediaMcp.createServer(params.userId, params.userType),
      },
    )

    try {
      for await (const chunk of queryGenerator) {
        if (chunk.type === 'assistant' && (chunk as any).message?.content) {
          for (const block of (chunk as any).message.content) {
            if (block.type === 'text' && typeof block.text === 'string') {
              assistantTextAccumulator += block.text
            }
          }
        }
      }
    }
    catch (err: any) {
      this.logger.warn({ taskId, error: err.message }, 'Agent post execution warning')
    }

    const resultObj: AgentPostResult = (Array.isArray(taskResult) ? taskResult[0] : taskResult) || {}
    const rawTitle = resultObj?.title || params.topic || 'Bài viết mới'
    const rawDescription = resultObj?.description || assistantTextAccumulator

    const title = cleanSocialPostText(rawTitle) || params.topic || 'Bài viết mới'
    const description = cleanSocialPostText(rawDescription)

    if (isInvalidAgentContent(description)) {
      throw new Error(`Agent returned invalid post content (upstream error, raw JSON or too short): "${description.slice(0, 120)}"`)
    }

    let medias: Array<{ url: string, type: string }> = resultObj?.medias || []

    // Deduplicate any existing medias by URL
    const seenUrls = new Set<string>()
    medias = medias.filter((m) => {
      if (!m?.url || seenUrls.has(m.url))
        return false
      seenUrls.add(m.url)
      return true
    })

    // If medias count is less than targetImageCount, generate distinct images in parallel
    if (targetImageCount > 0 && medias.length < targetImageCount) {
      const startIndex = medias.length
      this.logger.log(`[executeAgentPost] Target ${targetImageCount} images (existing: ${startIndex}) for platform ${params.platform || 'generic'}`)

      // 1. Gather any image prompts already returned by the main agent
      let candidatePrompts: string[] = (resultObj as any)?.imagePrompts || []
      if (!Array.isArray(candidatePrompts)) {
        candidatePrompts = []
      }
      candidatePrompts = candidatePrompts.filter(p => typeof p === 'string' && p.trim().length > 10)

      // 2. If the main agent didn't provide enough distinct image prompts, call AI to dynamically generate them
      if (candidatePrompts.length < targetImageCount) {
        this.logger.log(`[executeAgentPost] Calling AI to dynamically generate ${targetImageCount} distinct slide prompts for topic "${params.topic || title}"...`)
        const aiPrompts = await this.generateImagePromptsWithAi({
          topic: params.topic || title,
          title,
          description,
          brief: params.brief,
          brandName: params.brandName,
          brandTone: params.brandTone,
          targetCount: targetImageCount,
          platform: params.platform,
        })
        for (let i = 0; i < targetImageCount; i++) {
          if (!candidatePrompts[i] && aiPrompts[i]) {
            candidatePrompts[i] = aiPrompts[i]
          }
        }
      }

      // 3. Generate distinct images in PARALLEL to reduce latency and prevent request timeouts
      const domainWatermark = params.websiteUrl
        ? params.websiteUrl.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim()
        : ''
      const imageGenerationPromises: Array<Promise<{ url: string, type: string } | null>> = []
      for (let i = startIndex; i < targetImageCount; i++) {
        let slidePrompt = candidatePrompts[i] || `High quality, captivating photograph for social media slide ${i + 1} of ${targetImageCount}. Subject: "${params.topic || title}". Context: "${title}". Professional photography, 8k resolution, authentic and engaging visual composition.`
        if (domainWatermark && !slidePrompt.toLowerCase().includes(domainWatermark.toLowerCase())) {
          slidePrompt = `${slidePrompt} Visibly display the clean, legible domain text "${domainWatermark}" on a sleek UI element or subtle corner watermark.`
        }
        this.logger.log(`[executeAgentPost] Launching parallel generation for slide ${i + 1}/${targetImageCount}`)

        const rawSlideModel = (params as any).mediaModel
        const slideMediaModel = (!rawSlideModel || rawSlideModel === 'gemini-3.1-flash-image' || rawSlideModel === 'image-auto') ? 'gpt-image-2' : rawSlideModel

        imageGenerationPromises.push(
          this.mediaMcp.generateImageDirect({
            userId: params.userId,
            userType: params.userType,
            prompt: slidePrompt,
            model: slideMediaModel,
            aspectRatio: (params as any).aspectRatio || (isTikTok ? '9:16' : '1:1'),
            imageSize: (params as any).resolution || '1K',
          }).catch((mediaErr) => {
            this.logger.warn(`Slide ${i + 1} image generation failed in executeAgentPost: ${mediaErr.message}`)
            return null
          }),
        )
      }

      const generatedResults = await Promise.all(imageGenerationPromises)
      for (const gen of generatedResults) {
        if (gen?.url) {
          medias.push(gen)
        }
      }
    }

    if (isVideo && medias.length === 0) {
      const videoPrompt = (typeof resultObj?.videoPrompt === 'string' && resultObj.videoPrompt.trim().length > 10)
        ? resultObj.videoPrompt.trim()
        : await this.generateVideoPromptWithAi({
            topic: params.topic || title,
            title,
            description,
            platform: params.platform,
            durationSeconds: params.durationSeconds,
          })

      this.logger.log(`[executeAgentPost] Generating ${params.durationSeconds || 5}s video with model ${params.mediaModel || 'seedance_2.5'} for "${title}"`)
      const video = await this.mediaMcp.generateVideoDirect({
        userId: params.userId,
        userType: params.userType,
        prompt: videoPrompt,
        model: params.mediaModel,
        aspectRatio: params.aspectRatio || '9:16',
        resolution: params.resolution,
        durationSeconds: params.durationSeconds,
      })
      medias = [video]
    }

    let resolvedMedias = medias
    if (medias.length > 0 && !isVideo) {
      try {
        const maxWidth = isTikTok ? 1080 : 1920
        resolvedMedias = await this.resolveRelayJson(medias, { maxWidth })
      }
      catch (relErr: any) {
        this.logger.warn(`Failed to resolve relay medias in executeAgentPost: ${relErr.message}`)
      }
    }

    return {
      title,
      description,
      medias: resolvedMedias,
    }
  }

  /**
   * Calls AI to dynamically generate distinct, topic-specific image prompts for multi-slide posts.
   * Adapts completely to ANY subject (culinary, travel, fashion, business, lifestyle, pets, education, etc.).
   */
  private async generateImagePromptsWithAi(params: {
    topic: string
    title: string
    description: string
    brief?: string
    brandName?: string
    brandTone?: string
    targetCount: number
    platform?: string
  }): Promise<string[]> {
    try {
      const prompt = `You are an expert creative director for social media visual storytelling.
Generate exactly ${params.targetCount} completely distinct, creative, and evocative image generation prompts in English for an AI image generator (e.g. Gemini/Midjourney/Flux).

Post Context:
- Topic / Subject: "${params.topic}"
- Post Title: "${params.title}"
- Post Content: "${params.description.slice(0, 600)}"
${params.brief ? `- Brief: "${params.brief}"` : ''}
${params.brandName ? `- Brand Name: "${params.brandName}"` : ''}
${params.brandTone ? `- Brand Tone: "${params.brandTone}"` : ''}
- Platform: "${params.platform || 'social media'}"

Strict Guidelines:
1. Ground the visual theme strictly in the actual topic and subject of this post (for example: if food/culinary, describe appetizing meals, ingredients, kitchen ambience; if travel, stunning landscapes and authentic locations; if fashion/beauty, stylish outfits, textures, and models; if education/tips, clear illustrative visual moments; if tech/software, modern sleek interface and digital tools; etc.).
2. Every slide must feature a distinct composition, visual angle, and story progression (e.g. Slide 1: Striking hook/hero scene; Slide 2: Closeup details/core action; Slide 3: Real-world usage or atmosphere; Slide 4+: Emotion, result or community).
3. Under no circumstances should any slide prompt repeat or duplicate another slide's visual layout.
4. Each prompt must specify subject, action/arrangement, lighting, atmosphere, and photorealistic high resolution details.

Return ONLY a valid JSON object matching this structure:
{
  "imagePrompts": [
    "prompt for slide 1...",
    "prompt for slide 2..."
  ]
}`

      const text = await this.callAgentModel(prompt)
      const jsonMatch = text.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        if (Array.isArray(parsed?.imagePrompts) && parsed.imagePrompts.length > 0) {
          return parsed.imagePrompts.filter((p: any) => typeof p === 'string' && p.trim().length > 10)
        }
      }
    }
    catch (err: any) {
      this.logger.warn(`Failed to generate dynamic image prompts with AI: ${err.message}`)
    }

    // Dynamic contextual fallback adapting directly to the post's actual topic & title
    return Array.from({ length: params.targetCount }, (_, i) => {
      const slideAngles = [
        'Eye-catching centerpiece hook visual, vibrant atmospheric lighting, cinematic presentation',
        'Detailed closeup showcasing key textures, craftsmanship or intricate features',
        'Authentic lifestyle scene showing natural real-world interaction, warmth and human context',
        'Inspiring perspective capturing results, joy, community impact and aesthetic satisfaction',
      ]
      const angle = slideAngles[i] || `Distinct perspective ${i + 1}, dynamic creative angle`
      return `High quality, captivating photograph for social media slide ${i + 1} of ${params.targetCount}. Subject: "${params.topic}". Context: "${params.title}". Visual direction: ${angle}. Ultra-realistic 8K, professional photography, natural lighting.`
    })
  }

  /**
   * Generates a single cinematic video prompt (English) for short-form social videos.
   */
  private async generateVideoPromptWithAi(params: {
    topic: string
    title: string
    description: string
    platform?: string
    durationSeconds?: number
  }): Promise<string> {
    const duration = params.durationSeconds || 5

    try {
      const prompt = `You are an elite short-form video director for social commerce.
Write ONE English prompt for a ${duration}-second vertical (9:16) ${params.platform || 'social media'} product video.

Post context:
- Topic / Product: "${params.topic}"
- Title: "${params.title}"
- Post copy: "${params.description.slice(0, 500)}"

Requirements:
1. Ground every visual detail in the actual product and use case described above.
2. One continuous shot or at most 3 quick cuts with a clear action progression (problem -> product in action -> satisfying result).
3. Specify subject, action, camera movement, lighting, mood, and photorealistic quality.
4. No on-screen text, no captions, no logos, no watermarks, no distorted hands or faces.

Return ONLY the prompt text, no JSON, no explanations.`

      const text = await this.callAgentModel(prompt, 500)
      const cleaned = text.trim().replace(/^```[a-z]*\n?/i, '').replace(/```$/, '').trim()
      if (cleaned.length > 20) {
        return cleaned
      }
    }
    catch (err: any) {
      this.logger.warn(`Failed to generate video prompt with AI: ${err.message}`)
    }

    return `Cinematic vertical 9:16 product video about "${params.topic}". ${params.title}. ${params.description.slice(0, 300)} Smooth camera movement, natural lighting, photorealistic, no text overlays.`
  }

  private async callAgentModel(prompt: string, maxTokens = 2048): Promise<string> {
    const baseURL = (config.agent?.baseUrl || 'http://localhost:3000')
      .replace(/\/v1\/messages\/?$/, '')
      .replace(/\/messages\/?$/, '')
      .replace(/\/v1\/?$/, '')

    const client = new Anthropic({
      baseURL,
      apiKey: config.agent?.apiKey || 'omniroute',
      timeout: 45000,
    })

    const res = await client.messages.create({
      model: config.agent?.defaultModel || 'one',
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }],
    })

    return res.content.map(block => block.type === 'text' ? block.text : '').join('')
  }
}
