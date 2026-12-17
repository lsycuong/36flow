import { flow36AuthConfigSchema } from '@yikart/36flow-auth'
import { assetsConfigSchema } from '@yikart/assets'
import { baseConfig, createZodDto, i18nObjectSchema, selectConfig } from '@yikart/common'
import { AiLogChannel, mongodbConfigSchema } from '@yikart/mongodb'
import { redisConfigSchema } from '@yikart/redis'
import { redlockConfigSchema } from '@yikart/redlock'
import z from 'zod'
import { dashscopeConfigSchema } from './core/ai/libs/dashscope'
import { geminiConfigSchema } from './core/ai/libs/gemini'
import { grokConfigSchema } from './core/ai/libs/grok'
import { openaiConfigSchema } from './core/ai/libs/openai'
import { relayConfigSchema } from './core/ai/libs/relay/relay.config'
import { volcengineConfigSchema } from './core/ai/libs/volcengine'

const videoModelInputConstraintSchema = z.object({
  maxCount: z.number().int().min(0).optional(),
  formats: z.array(z.string()).optional(),
  minDuration: z.number().positive().optional(),
  maxDuration: z.number().positive().optional(),
  maxTotalDuration: z.number().positive().optional(),
  maxSizeMb: z.number().positive().optional(),
  minAspectRatio: z.number().positive().optional(),
  maxAspectRatio: z.number().positive().optional(),
  minWidth: z.number().int().positive().optional(),
  maxWidth: z.number().int().positive().optional(),
  minPixels: z.number().int().positive().optional(),
  maxPixels: z.number().int().positive().optional(),
  minFps: z.number().positive().optional(),
  maxFps: z.number().positive().optional(),
})

const videoModelInputConstraintsSchema = z.object({
  images: videoModelInputConstraintSchema.optional(),
  videos: videoModelInputConstraintSchema.optional(),
  audios: videoModelInputConstraintSchema.optional(),
}).optional()

const videoModelRuntimeFallbackSchema = z.object({
  channel: z.enum(AiLogChannel),
  model: z.string(),
}).strict()

const videoModelRuntimeModelSchema = z.object({
  model: z.string(),
  mode: z.string().optional(),
  resolution: z.string().optional(),
  fallback: videoModelRuntimeFallbackSchema.optional(),
}).strict()

export const aiModelsConfigSchema = z.object({
  chat: z.array(z.object({
    name: z.string(),
    description: z.string(),
    summary: z.string().optional(),
    logo: z.string().optional(),
    tags: z.array(i18nObjectSchema).default([]),
    mainTag: z.string().optional(),
    channel: z.enum(AiLogChannel),
    scenes: z.string().array().optional(),
    inputModalities: z.array(z.enum(['text', 'image', 'video', 'audio'])),
    outputModalities: z.array(z.enum(['text', 'image', 'video', 'audio'])),
  })),
  image: z.object({
    generation: z.array(z.object({
      name: z.string(),
      description: z.string(),
      summary: z.string().optional(),
      logo: z.string().optional(),
      tags: z.array(i18nObjectSchema).default([]),
      mainTag: z.string().optional(),
      runtimeModel: z.string().optional(),
      retry: z.number().int().min(0).optional(),
      sizes: z.array(z.string()),
      qualities: z.array(z.string()),
      styles: z.array(z.string()),
    })),
    edit: z.array(z.object({
      name: z.string(),
      description: z.string(),
      summary: z.string().optional(),
      logo: z.string().optional(),
      tags: z.array(i18nObjectSchema).default([]),
      mainTag: z.string().optional(),
      runtimeModel: z.string().optional(),
      retry: z.number().int().min(0).optional(),
      sizes: z.array(z.string()),
      maxInputImages: z.number(),
    })),
  }),
  video: z.object({
    generation: z.array(z.object({
      name: z.string(),
      description: z.string(),
      summary: z.string().optional(),
      logo: z.string().optional(),
      tags: z.array(i18nObjectSchema).default([]),
      mainTag: z.string().optional(),
      channel: z.enum(AiLogChannel),
      modes: z.array(z.enum(['text2video', 'image2video', 'flf2video', 'lf2video', 'multi-image2video', 'multi-ref', 'video2video'])),
      resolutions: z.array(z.string()),
      durations: z.array(z.number()),
      maxInputImages: z.number().int().min(0),
      inputConstraints: videoModelInputConstraintsSchema,
      aspectRatios: z.array(z.string()),
      runtimeModels: z.array(videoModelRuntimeModelSchema).optional(),
      defaults: z.object({
        resolution: z.string().optional(),
        aspectRatio: z.string().optional(),
        duration: z.number().optional(),
      }),
      queuePriority: z.number().int().min(1).max(2097152).optional(),
      retry: z.number().int().min(0).optional(),
    })),
  }),
})

export const aiConfigSchema = z.object({
  models: aiModelsConfigSchema,
  openai: openaiConfigSchema,
  volcengine: z.object({
    ...volcengineConfigSchema.shape,
    callbackUrl: z.string().optional(),
  }),
  grok: grokConfigSchema,
  dashscope: dashscopeConfigSchema,
  gemini: geminiConfigSchema,
  relay: relayConfigSchema.optional(),
  anthropic: z.object({
    baseUrl: z.string(),
    apiKey: z.string(),
  }),
  draftGeneration: z.object({
    planner: z.object({
      defaultModel: z.string(),
    }),
    queue: z.object({
      lowPriorityMinPriority: z.number().int().min(1).max(2097152),
      lowPriorityConcurrency: z.number().int().min(1),
    }).default({
      lowPriorityMinPriority: 1000,
      lowPriorityConcurrency: 2,
    }),
    imageModels: z.array(z.object({
      model: z.string().describe('Public-facing model name'),
      displayName: z.string().describe('Display name'),
      runtimeModel: z.string().optional().describe('Actual upstream model name invoked'),
      queuePriority: z.number().int().min(1).max(2097152).optional().describe('BullMQ priority; lower values ​​indicate higher priority'),
      tags: z.array(i18nObjectSchema).default([]),
      supportedAspectRatios: z.array(z.string()).describe('List of supported image aspect ratios'),
      maxInputImages: z.number().int().min(1).describe('Maximum number of input reference images'),
      pricing: z.array(z.object({
        resolution: z.string().describe('Resolution, e.g., 1K, 2K, 4K'),
      })),
    })),
  }),
})

const defaultAgentModels = [
  'claude-sonnet-4-6',
  'claude-opus-4-6-thinking',
]

const agentModelNameSchema = z.string().min(1).regex(/^[^,]+$/)

// Agent 配置
export const agentConfigSchema = z.object({
  baseUrl: z.string(),
  apiKey: z.string(),
  models: z.array(agentModelNameSchema).min(1).default(defaultAgentModels).describe('List of models available to the agent'),
  defaultModel: agentModelNameSchema.default('auto-model').describe('Default model for the agent'),
  backgroundModel: agentModelNameSchema.default('auto-model').describe('Model for agent background sub-tasks'),
  thinkModel: agentModelNameSchema.default('auto-model').describe('Model for agent reasoning tasks'),
  taskTimeoutMs: z.number().default(60 * 60 * 1000).describe('Agent task timeout (milliseconds); default is 60 minutes'),
}).superRefine((agent, ctx) => {
  const configuredModels = new Set(agent.models)

  for (const [field, model] of Object.entries({
    defaultModel: agent.defaultModel,
    backgroundModel: agent.backgroundModel,
    thinkModel: agent.thinkModel,
  })) {
    if (!configuredModels.has(model)) {
      ctx.addIssue({
        code: 'custom',
        path: [field],
        message: `${field} must be included in agent.models`,
      })
    }
  }
})

const serverClientConfigSchema = z.object({
  baseUrl: z.string(),
})

export const appConfigSchema = z.object({
  ...baseConfig.shape,
  auth: flow36AuthConfigSchema,
  redis: redisConfigSchema,
  mongodb: mongodbConfigSchema,
  redlock: redlockConfigSchema,
  serverClient: serverClientConfigSchema,
  assets: assetsConfigSchema,
  ai: aiConfigSchema,
  agent: agentConfigSchema,
})

export class AppConfig extends createZodDto(appConfigSchema) { }

export const config = selectConfig(AppConfig)
