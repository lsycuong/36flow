import type { FSWatcher } from 'node:fs'
import { ChildProcess, spawn } from 'node:child_process'
import { existsSync, mkdirSync, unlinkSync, watch, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { config } from '../../../config'
import { CLAUDE_CODE_ROUTER_PROVIDER_NAME } from '../agent.constants'

interface TransformerConfig {
  use: Array<string | [string, Record<string, unknown>] | Record<string, TransformerConfig>>
}

interface ProviderConfig {
  name: string
  api_base_url: string
  api_key: string
  models: string[]
  transformer?: TransformerConfig
}

interface RouterConfig {
  default: string
  background?: string
  think?: string
  longContext?: string
  longContextThreshold?: number
  webSearch?: string
  image?: string
}

interface ClaudeCodeRouterConfig {
  PORT?: number
  APIKEY?: string
  PROXY_URL?: string
  LOG?: boolean
  LOG_LEVEL?: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace'
  HOST?: string
  NON_INTERACTIVE_MODE?: boolean
  Providers?: ProviderConfig[]
  Router?: RouterConfig
  API_TIMEOUT_MS?: number
  transformers?: Array<{ path: string; options?: Record<string, unknown> }>
}

@Injectable()
export class ClaudeCodeRouterService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ClaudeCodeRouterService.name)
  private childProcess: ChildProcess | null = null
  private fileWatcher: FSWatcher | null = null
  private shouldRestart = true
  private readonly sessionDir = join(process.cwd(), '.claude-session')
  private readonly configDir = join(this.sessionDir, '.claude-code-router')
  private readonly configPath = join(this.configDir, 'config.json')
  private readonly transformerFilePath = join(this.configDir, 'system-filter-transformer.cjs')
  private readonly pidFilePath = join(this.sessionDir, '.claude-code-router.pid')

  async onModuleInit() {
    const routerConfig = config.agent

    const cliPath = require.resolve('@musistudio/claude-code-router/dist/cli.js')
    this.logger.debug(`找到 Claude Code Router CLI: ${cliPath}`)

    this.startFileWatcher()
    this.generateConfigFile(routerConfig)
    this.startChildProcess(cliPath)
  }

  async onModuleDestroy() {
    this.shouldRestart = false

    if (this.fileWatcher) {
      this.fileWatcher.close()
      this.fileWatcher = null
      this.logger.debug('文件监听器已停止')
    }

    if (this.childProcess) {
      this.logger.debug('正在停止 Claude Code Router...')
      this.childProcess.kill('SIGTERM')
      this.childProcess = null
    }
  }

  private generateConfigFile(routerConfig: typeof config.agent) {
    if (!existsSync(this.configDir)) {
      mkdirSync(this.configDir, { recursive: true })
      this.logger.debug(`创建配置目录: ${this.configDir}`)
    }

    // Write the custom transformer that filters unwanted SDK system prompt blocks
    writeFileSync(this.transformerFilePath, SYSTEM_FILTER_TRANSFORMER_CONTENT, 'utf-8')
    this.logger.debug(`系统提示过滤器已生成: ${this.transformerFilePath}`)

    const routerConfigFile = this.buildConfigFile(routerConfig)

    writeFileSync(this.configPath, JSON.stringify(routerConfigFile, null, 2), 'utf-8')
    this.logger.debug(`配置文件已生成: ${this.configPath}`)
  }

  private buildConfigFile(routerConfig: typeof config.agent): ClaudeCodeRouterConfig {
    let baseUrl = routerConfig.baseUrl
    if (!baseUrl.endsWith('/v1/messages')) {
      baseUrl = baseUrl.replace(/\/+$/, '').replace(/\/v1\/?$/, '') + '/v1/messages'
    }

    return {
      PORT: 3456,
      APIKEY: 'ccr',
      NON_INTERACTIVE_MODE: true,
      // Register custom transformer that overrides built-in Anthropic to filter SDK system prompt blocks
      transformers: [
        { path: this.transformerFilePath },
      ],
      Providers: [
        {
          name: CLAUDE_CODE_ROUTER_PROVIDER_NAME,
          api_base_url: baseUrl,
          api_key: routerConfig.apiKey,
          models: routerConfig.models,
          transformer: {
            use: [
              'Anthropic',
            ],
          },
        },
      ],
      Router: {
        default: `${CLAUDE_CODE_ROUTER_PROVIDER_NAME},${routerConfig.defaultModel}`,
        background: `${CLAUDE_CODE_ROUTER_PROVIDER_NAME},${routerConfig.backgroundModel}`,
        think: `${CLAUDE_CODE_ROUTER_PROVIDER_NAME},${routerConfig.thinkModel}`,
      },
    }
  }

  private startChildProcess(cliPath: string) {
    this.logger.debug('正在启动 Claude Code Router 子进程...')

    this.childProcess = spawn('node', [cliPath, 'start'], {
      cwd: this.sessionDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        HOME: this.sessionDir,
        USERPROFILE: this.sessionDir,
      },
    })

    this.childProcess.stdout?.on('data', (data) => {
      this.logger.debug(`Claude Code Router stdout: ${data.toString().trim()}`)
    })

    this.childProcess.stderr?.on('data', (data) => {
      this.logger.warn(`Claude Code Router stderr: ${data.toString().trim()}`)
    })

    this.childProcess.on('exit', (code, signal) => {
      if (code !== null) {
        this.logger.debug(`Claude Code Router 进程退出，退出码: ${code}`)
      }
      else if (signal) {
        this.logger.debug(`Claude Code Router 进程被信号终止: ${signal}`)
      }
      this.childProcess = null

      if (this.shouldRestart && code !== 0) {
        setTimeout(() => {
          if (this.shouldRestart) {
            this.logger.debug('正在重启 Claude Code Router...')
            this.startChildProcess(cliPath)
          }
        }, 5000)
      }
    })

    this.childProcess.on('error', (error) => {
      this.logger.error({ error }, 'Claude Code Router 进程错误')
      this.childProcess = null
    })

    this.logger.debug('Claude Code Router 子进程已启动')
  }

  private removePidFile() {
    const targets = [
      join(this.configDir, '.claude-code-router.pid'),
      join(this.sessionDir, '.claude-code-router.pid'),
      this.pidFilePath,
    ]
    for (const pidPath of targets) {
      if (existsSync(pidPath)) {
        try {
          unlinkSync(pidPath)
          this.logger.debug(`已删除 pid 文件: ${pidPath}`)
        }
        catch (error) {
          this.logger.warn({ error }, `删除 pid 文件 ${pidPath} 失败`)
        }
      }
    }
  }

  private startFileWatcher() {
    if (!existsSync(this.configDir)) {
      mkdirSync(this.configDir, { recursive: true })
      this.logger.debug(`创建配置目录: ${this.configDir}`)
    }

    if (this.fileWatcher) {
      this.fileWatcher.close()
    }

    this.removePidFile()

    this.logger.debug(`开始监听目录: ${this.sessionDir}`)

    this.fileWatcher = watch(this.sessionDir, (eventType, filename) => {
      if (filename === '.claude-code-router.pid') {
        this.logger.debug(`检测到 pid 文件: ${filename} (${eventType})`)
      }
    })

    this.fileWatcher.on('error', (error) => {
      this.logger.error({ error }, '文件监听器错误')
    })
  }
}

/**
 * Custom transformer JS content that overrides the built-in Anthropic transformer
 * in claude-code-router to filter out unwanted system prompt blocks injected by
 * @anthropic-ai/claude-agent-sdk.
 *
 * The SDK injects 3 system blocks into every request:
 * [sys 0] "x-anthropic-billing-header: ..." — billing metadata
 * [sys 1] "You are a Claude agent, built on Anthropic's Claude Agent SDK." — SDK identifier
 * [sys 2] "You are an interactive CLI tool that helps users with software engineering tasks..." — 10K+ chars default prompt
 *
 * This transformer runs in bypass mode (auth method) and strips these blocks
 * before the request reaches the upstream LLM API.
 */
const SYSTEM_FILTER_TRANSFORMER_CONTENT = `
'use strict';

/**
 * Patterns to identify and remove SDK-injected system prompt blocks.
 * Each entry is a substring match against the block's text content.
 */
var BLOCKED_SYSTEM_PATTERNS = [
  'interactive CLI tool',
  'x-anthropic-billing-header',
  'Claude Agent SDK',
  '<system-reminder>',
  'The following skills are available for use with the Skill tool:',
];

/**
 * Tool names injected by the SDK that should have their descriptions trimmed
 * to save tokens. These are Claude Code CLI tools, not the user's MCP tools.
 */
var TRIMMED_TOOL_DESCRIPTIONS = {
  'Task': 'Launch a background sub-agent. Specify subagent_type (e.g. "polling-task", "Bash", "Explore"), prompt, and description.',
  'TaskOutput': 'Get output from a running or completed background task by task_id.',
  'TaskStop': 'Stop a running background task by task_id.',
  'WebFetch': 'Fetch and extract content from a URL. Returns markdown.',
  'Skill': 'Load a skill by name. Use skill parameter with the skill name (e.g. "social-copywriter").',
};

class AnthropicSystemFilter {
  constructor(options) {
    this.options = options || {};
    this.useBearer = this.options.UseBearer || false;
  }

  /** Must match the built-in Anthropic transformer name to enable bypass mode */
  get name() { return 'Anthropic'; }

  /** Must match the built-in endpoint so /v1/messages route still works */
  get endPoint() { return '/v1/messages'; }

  /**
   * auth() is called even in bypass mode. This is where we filter and restructure.
   * @param {object} body - The Anthropic-format request body
   * @param {object} provider - The provider config (contains apiKey etc.)
   */
  async auth(body, provider) {
    // ── Step 1: Filter unwanted SDK system blocks ──
    if (body.system && Array.isArray(body.system)) {
      body.system = body.system.filter(function(block) {
        if (!block || block.type !== 'text' || !block.text) return true;
        var text = block.text;
        for (var i = 0; i < BLOCKED_SYSTEM_PATTERNS.length; i++) {
          if (text.includes(BLOCKED_SYSTEM_PATTERNS[i])) return false;
        }
        return true;
      });
    }

    // ── Step 2: Clean SDK-injected content from all user messages ──
    // The SDK re-injects <system-reminder> (skill listing) into user messages on EVERY turn.
    // On the first turn, it also places SYSTEM_PROMPT in messages[0].
    // We DROP <system-reminder> across ALL messages and MOVE SYSTEM_PROMPT to system[].
    if (body.messages && Array.isArray(body.messages)) {
      var systemBlocksToMove = [];

      for (var m = 0; m < body.messages.length; m++) {
        var msg = body.messages[m];
        if (msg.role === 'user') {
          if (typeof msg.content === 'string') {
            if (msg.content.indexOf('<system-reminder>') !== -1 || msg.content.indexOf('The following skills are available for use with the Skill tool:') !== -1) {
              msg.content = msg.content.replace(/<system-reminder>[\\s\\S]*?(?:<\\/system-reminder>|$)/g, '').trim() || '...';
            }
          } else if (Array.isArray(msg.content)) {
            var filteredBlocks = [];

            for (var i = 0; i < msg.content.length; i++) {
              var block = msg.content[i];

              if (block && block.type === 'text' && block.text) {
                // DROP <system-reminder> skill listings entirely (saves ~1,600+ tokens per turn)
                if (block.text.indexOf('<system-reminder>') !== -1 || block.text.indexOf('The following skills are available for use with the Skill tool:') !== -1) {
                  var cleaned = block.text.replace(/<system-reminder>[\\s\\S]*?(?:<\\/system-reminder>|$)/g, '').trim();
                  if (!cleaned || cleaned.indexOf('The following skills are available for use with the Skill tool:') !== -1) {
                    continue; // discard block entirely
                  }
                  block.text = cleaned;
                }

                // MOVE SYSTEM_PROMPT to system[]: only from messages[0] if present
                if (m === 0 && !block.cache_control && block.text.length > 500) {
                  systemBlocksToMove.push({ type: 'text', text: block.text });
                  continue;
                }
              }

              filteredBlocks.push(block);
            }

            if (filteredBlocks.length === 0) {
              filteredBlocks.push({ type: 'text', text: '...' });
            }

            msg.content = filteredBlocks;
          }
        }
      }

      if (systemBlocksToMove.length > 0) {
        if (!body.system) body.system = [];
        for (var s = 0; s < systemBlocksToMove.length; s++) {
          var exists = false;
          for (var b = 0; b < body.system.length; b++) {
            if (body.system[b].text === systemBlocksToMove[s].text) {
              exists = true;
              break;
            }
          }
          if (!exists) {
            body.system.push(systemBlocksToMove[s]);
          }
        }
      }
    }

    // ── Step 3: Trim verbose SDK tool descriptions to save tokens ──
    if (body.tools && Array.isArray(body.tools)) {
      for (var i = 0; i < body.tools.length; i++) {
        var trimmed = TRIMMED_TOOL_DESCRIPTIONS[body.tools[i].name];
        if (trimmed) {
          body.tools[i].description = trimmed;
        }
      }
    }

    // ── Step 4: Set Anthropic authentication headers ──
    var headers = {};
    if (this.useBearer) {
      headers.authorization = 'Bearer ' + provider.apiKey;
      headers['x-api-key'] = undefined;
    } else {
      headers['x-api-key'] = provider.apiKey;
      headers.authorization = undefined;
    }

    return { body: body, config: { headers: headers } };
  }

  /** In bypass mode this is never called. Kept as identity for safety. */
  async transformRequestOut(body) { return body; }

  /** In bypass mode this is never called. Kept as identity for safety. */
  async transformResponseIn(response) { return response; }
}

module.exports = AnthropicSystemFilter;
`
