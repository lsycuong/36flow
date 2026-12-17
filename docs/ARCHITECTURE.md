# 36Flow Architecture & Controls

Reference architecture derived directly from `project/36flow-backend`, `project/36flow-web`, `project/agent-reach`, `nginx/nginx.conf`, and `docker-compose.yml`.

## System Flow

```mermaid
flowchart LR
    UI["36flow-web\nNext.js 14 (:3000)"] -->|"HTTP / SSE"| GW["Nginx Gateway\n(:8080 / :9000)"]
    GW -->|"/api/ai/*, /api/agent/*"| AI["36flow-ai\nNestJS (:3010)"]
    GW -->|"/api/*"| SRV["36flow-server\nNestJS (:3002)"]
    GW -->|"/oss/, :9000"| S3["RustFS S3\n(:9000 / :9001)"]

    AI -->|"internal HTTP"| SRV
    SRV -->|"AiClient (:3010)"| AI
    AI -->|"Anthropic SDK"| CCR["claude-code-router\n(127.0.0.1:3456)"]
    AI -->|"HTTP (:3050) / CLI"| AR["agent-reach\nExpress + Python"]
    AI -->|"LLM & Media APIs"| EXT_AI["OpenAI / Anthropic / Gemini\nGrok / Volcengine / DashScope"]

    SRV -->|"MCP HTTP & SSE"| MCP["MCP Clients\n(/unified, /brands, /campaigns,\n/channels, /content)"]
    SRV -->|"OAuth / Publish / Relay"| SOC["Social Channels & Relay"]

    SRV <-->|"Mongoose"| DB[("MongoDB rs0\n(:27017)")]
    AI <-->|"Mongoose"| DB
    SRV <-->|"BullMQ / Redlock"| REDIS[("Redis\n(:6379)")]
    AI <-->|"BullMQ / Redlock"| REDIS
```

---

## Workspace & Module Inventory

### Backend (`project/36flow-backend`)

Nx monorepo (`@yikart/source`, `pnpm@10.33.0`) containing **2 applications** and **15 shared libraries**:

- **Applications (`apps/`)**
  - `36flow-server` (`port: 3002`) — `AppModule` registers `ScheduleModule`, `ConfigEditorModule`, `MongodbModule`, `ChannelDbModule`, `Flow36QueueModule`, `ServerRedisModule`, `Flow36AuthModule`, `RedlockModule`, `Flow36AiClientModule`, `AssetsModule`, `UserModule`, `ContentModule`, `ChannelsModule`, `PublishModule`, `CampaignsModule`, `BrandsModule`, `BusinessModule`, `ShortLinkModule`, `ApiKeyModule`, `RelayModule`, `PaymentModule`, plus MCP modules (`ChannelsMcpModule`, `ContentMcpModule`, `BrandsMcpModule`, `CampaignsMcpModule`, `UnifiedMcpModule`).
  - `36flow-ai` (`port: 3010`) — `AppModule` registers `AiAvailabilityModule`, `ScheduleModule`, `ConfigEditorModule`, `MongodbModule`, `Flow36QueueModule`, `RedlockModule`, `Flow36AuthModule`, `AssetsModule`, `AiModule` (`ChatModule`, `LogsModule`, `ImageModule`, `VideoModule`, `AideoModule`, `ModelsConfigModule`, `AssetsModule`, `RelayMediaModule`), `AgentModule` (`ClaudeCodeRouterModule`, `AgentReachModule`, `CampaignModule`, and 24 skills under `src/core/agent/skills/`), `CommentReplyModule`, `InternalModule`, `DraftGenerationModule`.
- **Libraries (`libs/`)**
  - `36flow-ai-client`, `36flow-ai-shared`, `36flow-auth`, `36flow-queue`, `36flow-server-shared`, `ali-oss`, `assets`, `aws-s3`, `channel-db`, `common`, `config-editor`, `mongodb`, `nest-mcp`, `redis`, `redlock`.

### Frontend (`project/36flow-web`)

Next.js 14 App Router UI (`dev` on port `3000`) with localized routes under `src/app/[lng]/`:

- `/[lng]` — Agent Chat workspace (`/` home)
- `/[lng]/chat`, `/[lng]/chat/[taskId]` — Agent task conversation & execution stream
- `/[lng]/campaigns`, `/[lng]/campaigns/[campaignId]` — Campaign studio & milestone calendar
- `/[lng]/accounts`, `/[lng]/accounts/auth` — Connected social channels, OAuth & publish calendar
- `/[lng]/draft-box` — Multi-channel draft box & AI batch generation bar
- `/[lng]/ai-social` — Social media AI generator
- `/[lng]/agent-assets` — Generated media & asset library
- `/[lng]/data-statistics` — Channel & work analytics
- `/[lng]/tasks-history` — Historical agent tasks
- `/[lng]/pricing` — Plans & credits
- `/[lng]/auth`, `/[lng]/auth/login` — Email OTP & Google login
- `/shortLink`, `/healthz`, `/[lng]/websit/*` — Short-link redirect, health check, and legal/plugin docs pages

### Research Bridge (`project/agent-reach`)

Python package (`agent-reach` CLI, Python `>= 3.10`) paired with an Express bridge (`server.js`, default port `3050`, dashboard static assets in `public/`).

---

## Core Endpoints / Commands / Controls

> Note: `libs/common/src/starter.ts` enables URI versioning (`VersioningType.URI`) on NestJS apps (`@Controller({ path, version })` maps to `/v1/...` or `/v2/...`). When accessed behind `nginx/nginx.conf` (`:8080`), requests under `/api/` are rewritten by stripping the `/api` prefix before forwarding to `:3002` or `:3010`.

### HTTP & REST Endpoints

| Service | Route / Prefix | Auth / Notes | Source |
|---|---|---|---|
| **Gateway (`nginx`)** | `GET /_nhealth` | Proxy health check (`200 healthy`) | `nginx/nginx.conf` |
| **Gateway (`nginx`)** | `/api/ai/*`, `/api/agent/*` | Rewrites `/api/(.*)` → `/$1` to `36flow-ai:3010` | `nginx/nginx.conf` |
| **Gateway (`nginx`)** | `/api/*` | Rewrites `/api/(.*)` → `/$1` to `36flow-server:3002` | `nginx/nginx.conf` |
| **36flow-server / ai** | `GET /health` | Service liveness check | `libs/common/src/starter.ts` |
| **36flow-server** | `/v2/login/*`, `/v2/user/*` | Google / email OTP login, profile, credits | `core/user/{login,user}.controller.ts` |
| **36flow-server** | `/api-key/*` | Create, list, delete API keys | `core/api-key/api-key.controller.ts` |
| **36flow-server** | `/v1/brands/*` | Brand DNA CRUD & default brand lookup | `core/brands/brands.controller.ts` |
| **36flow-server** | `/v1/businesses/*` | Multi-workspace RBAC, invites, audit log | `core/business/*.controller.ts` |
| **36flow-server** | `/v2/campaigns/*` | Plan, stream plan, CRUD, launch, toggle | `core/campaigns/campaigns.controller.ts` |
| **36flow-server** | `/v2/channels/accounts/*`, `/v2/channels/account-groups/*` | Channel accounts, groups & analytics | `core/channels/accounts/*.controller.ts` |
| **36flow-server** | `/v2/channels/accounts/auth/*`, `/v2/channels/relay/*` | OAuth flows, QR auth & Relay callback | `core/channels/auth/`, `core/channels/relay/` |
| **36flow-server** | `/v2/channels/platforms/*` | Platform metadata, publish options, webhooks | `core/channels/platforms/platforms.controller.ts` |
| **36flow-server** | `/v2/channels/publish/{flows,records,tasks}/*` | Publish flows, queued/published records, task retry/cancel | `core/channels/publish/` |
| **36flow-server** | `/v2/channels/engagement/*`, `/v2/channels/analytics/overview`, `/v2/channels/works/*` | Comments, overview analytics, work lookups | `core/channels/{engagement,analytics,works}/` |
| **36flow-server** | `/material/*`, `/material/group/*`, `/media/*`, `/media/group/*` | Draft materials, media assets & groups | `core/content/*.controller.ts` |
| **36flow-server** | `GET /shortLink/:code`, `POST /payment/acb/sync`, `/config/*` | Short-link redirect, payment sync, config editor | `core/short-link/`, `core/payment/`, `app.module.ts` |
| **36flow-ai** | `/agent/tasks*` | Create/list/get/patch/delete/share/abort agent tasks | `core/agent/agent.controller.ts` |
| **36flow-ai** | `/ai/chat*`, `/ai/models/*`, `/ai/image/*`, `/ai/video/*`, `/ai/aideo/*`, `/ai/assets` | Chat completions, image/video generation & Aideo tasks | `core/ai/**/*.controller.ts` |
| **36flow-ai** | `/v2/ai/comment-reply/*`, `/ai/draft-generation/*` | AI comment-reply & batch draft generation | `core/comment-reply/`, `core/draft-generation/` |
| **36flow-ai** | `/internal/ai/draft-generation/*`, `/internal/ai/campaign/plan*`, `/internal/ai/agent/generate-post` | Service-to-service endpoints (called by `36flow-server`) | `core/internal/draft-generation.controller.ts` |
| **agent-reach** | `GET /api/status`, `GET /api/v2ex/{hot,latest,replies/:id}`, `POST /api/web/read`, `POST /api/youtube/info`, `POST /api/github/search`, `POST /api/rss/read`, `POST /api/platform/query`, `POST /api/config/{set,browser}`, `POST /api/cli/run` | Express research & configuration bridge (`:3050`) | `project/agent-reach/server.js` |

### MCP Servers & Tools (`36flow-server`)

Each `McpModule.forRoot({ apiPrefix })` mounts Streamable HTTP (`POST`/`GET`/`DELETE /<prefix>/mcp`) and SSE (`GET /<prefix>/sse`, `POST /<prefix>/messages`):

| MCP Prefix | Module | Exposed Tools (`@Tool`) |
|---|---|---|
| `/unified/*` | `UnifiedMcpModule` | Aggregated `ChannelsMcpModule` + `ContentMcpController` + `DraftGenerationMcpController` (`createVideoDraft`, `createImageTextDraft`, `getDraftTaskStatus`) |
| `/brands/*` | `BrandsMcpModule` | `listBrands`, `getDefaultBrand`, `getBrandById`, `getBrandByName` |
| `/campaigns/*` | `CampaignsMcpModule` | `createCampaignDraft` |
| `/channels/*` | `ChannelsMcpModule` | `createChannelPublishFlow`, `listChannelPublishRecords`, `getChannelPublishRecord`, `publishChannelTaskNow`, `cancelChannelPublishTask`, `updateChannelPublishAt`, `requestChannelPublishUpdate`, `listChannelPlatforms`, `getChannelPlatform`, `listBilibiliChannelPlatformCategories`, `listYoutubeChannelPlatformCategories`, `getChannelWorkLinkInfo`, `listChannelWorks`, `getChannelWorkDetail`, `verifyChannelWorkOwnership`, `getChannelAccountAnalytics`, `getChannelWorkAnalytics`, `listChannelEngagementComments`, `submitChannelEngagementComment`, `callChannelEngagementFunction`, `directPublish`, `listChannelCandidates` |
| `/content/*` | `ContentMcpModule` | `getMediaGroupInfoByName`, `createMedia`, `getDraftGroupInfoByName`, `createDraft`, `listDrafts`, `getDraftDetail`, `deleteDraft`, `listMedia`, `listDraftGroups`, `listMediaGroups` |

### Queues & Background Schedulers

- **BullMQ Queues (`QueueName` in `libs/36flow-queue/src/enums/queue-name.enum.ts`)**: `bull_material_generate`, `post_publish`, `post_media_task`, `ai_image_async`, `engagement_task_distribution`, `engagement_reply_to_comment_task`, `dump_social_media_avatar`, `update_published_post`, `content_generation_task`, `agent_task_analysis`, `place_draft_generation`, `place_draft_generation_low_priority`.
- **NestJS Schedulers**: `CampaignCronScheduler`, `PublishScheduler`, `EngagementPollerScheduler`, `CredentialHealthScheduler` (`36flow-server`); `AgentTaskTimeoutScheduler`, `AideoTaskStatusScheduler`, `VideoTaskStatusScheduler`, `DraftGenerationMemoryScheduler` (`36flow-ai`).

### CLI & Package Commands

| Scope | Command | Purpose | Source |
|---|---|---|---|
| **Backend** | `pnpm ai:serve` / `pnpm server:serve` | Run `36flow-ai` (`:3010`) or `36flow-server` (`:3002`) via Nx | `project/36flow-backend/package.json` |
| **Backend** | `pnpm lint` | Run Nx ESLint across all workspace projects | `project/36flow-backend/package.json` |
| **Backend** | `pnpm nx run-many --target=build --nxBail --outputStyle=static` | Type-check & build all 17 apps and libs (CI check) | `.github/workflows/backen-check.yml` |
| **Backend** | `pnpm docker:build:ai` / `docker:build:server` / `docker:build:all` | Build backend Docker images | `project/36flow-backend/package.json` |
| **Frontend** | `pnpm dev` / `pnpm dev:local` | Start Next.js dev server on `:3000` | `project/36flow-web/package.json` |
| **Frontend** | `pnpm type-check` / `pnpm lint` / `pnpm build` | TypeScript check, ESLint, Next.js production build | `project/36flow-web/package.json` |
| **Frontend** | `pnpm test` / `pnpm test:ui` | Run Playwright E2E test suite | `project/36flow-web/package.json` |
| **Agent Reach** | `agent-reach {setup,install,configure,doctor,uninstall,skill,format,transcribe,check-update,watch,version}` | Manage research channels & diagnostics | `project/agent-reach/agent_reach/cli.py` |
| **Agent Reach** | `npm start` / `npm run dev` | Start Express bridge (`server.js`) on `:3050` | `project/agent-reach/package.json` |
| **Root Infra** | `docker compose up -d` / `bash scripts/build.sh` | Start local infra stack / build all local Docker images | `docker-compose.yml`, `scripts/build.sh` |
