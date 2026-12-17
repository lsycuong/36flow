# 36Flow — Autonomous AI Marketing & Campaign Agent

An end-to-end **Autonomous AI Campaign & Content Agent** platform for planning multi-channel marketing campaigns, generating brand-consistent copy and media, orchestrating agent workflows via MCP, and publishing across social channels.

![Preview](docs/screenshots/preview.png)

![Publish Calendar](docs/screenshots/publish-calendar.png)

> **Upstream Attribution & License**  
> This repository is a customized fork and architectural extension of the open-source **[yikart/AiToEarn](https://github.com/yikart/AiToEarn)** project (MIT License), and integrates **[Agent-Reach](https://github.com/Panniantong/Agent-Reach)** (MIT License) for real-time internet research. See [LICENSE](./LICENSE) for full license terms.

---

## Core Capabilities

- **Autonomous Campaign Planning**: Generates multi-day / rolling-phase campaign roadmaps (`CampaignsModule` + `CampaignCronScheduler`) with audience objectives, posting cadence, asset allocation (`TEXT_ONLY`, `SINGLE_IMAGE`, `MULTI_IMAGE`, `VIDEO`), and automated scheduling.
- **Multi-Agent Content & Media Generation**: Orchestrates 24 specialized agent skills (`planning-campaigns`, `social-copywriter`, `brand-guidelines`, `generating-images`, `generating-videos`, `editing-videos`, `analyzing-videos`, `realtime-internet-research`, and more) to produce platform-adapted copy, visuals, and short-form videos.
- **Brand Context (Brand DNA)**: Injects brand voice, tone, positioning, and allowed/prohibited vocabulary across campaign planners, copywriters, and automated comment-reply agents (`BrandsModule`, `BrandsMcpModule`, `BusinessModule` workspace scoping).
- **Multi-Channel Publishing & Engagement**: Unified OAuth/relay channel management, scheduled publishing flows, direct publishing, analytics, and AI comment-reply automation (`ChannelsModule`, `PublishModule`, `EngagementReplyConsumer`).
- **MCP Server Integration (`unified-mcp`)**: Exposes campaign, brand, content, draft-generation, and channel-publishing capabilities over the Model Context Protocol (`UnifiedMcpModule`, `ChannelsMcpModule`, `ContentMcpModule`, `BrandsMcpModule`, `CampaignsMcpModule`) for seamless integration with agent runtimes and external AI clients.
- **Real-Time Web & Social Research (`agent-reach`)**: Multi-backend internet research service (Exa, RSS, Jina Reader, YouTube, Reddit, GitHub, Bilibili, V2EX) providing live trend and competitor context during campaign planning.

---

## System Architecture

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the service flow diagram, workspace library breakdown, and verified endpoints/commands reference.

```text
36flow/
├── docs/
│   ├── ARCHITECTURE.md          # System topology, flow diagram, endpoints & controls
│   └── screenshots/             # UI preview & calendar screenshots
├── project/
│   ├── 36flow-backend/          # Nx monorepo (NestJS + TypeScript, 2 apps + 15 libs)
│   │   ├── apps/
│   │   │   ├── 36flow-server/   # Core API, Campaigns, Channels, Brands, Cron, Unified MCP (:3002)
│   │   │   └── 36flow-ai/       # AI Agent Runtime, Skills Engine, Media/Copy/Reply Services (:3010)
│   │   └── libs/                # Shared MongoDB, Redis, Redlock, BullMQ, Auth, S3/OSS, MCP libs
│   ├── 36flow-web/              # Next.js 14 (App Router) Web App & Campaign Studio UI (:3000)
│   └── agent-reach/             # Python CLI + Express bridge for real-time internet research (:3050)
├── nginx/                       # Reverse proxy, CORS & S3 upload routing config (:8080, :9000)
├── scripts/                     # Infrastructure init (`init.mjs`), local build (`build.sh`) & optional SMTP auth
└── docker-compose.yml           # Local infrastructure stack (MongoDB ReplicaSet, Redis, RustFS, Nginx)
```

### Key Modules & Services

| Component | Path | Port | Responsibility |
|---|---|---|---|
| **Core Server** | `project/36flow-backend/apps/36flow-server` | `3002` | REST API, campaign lifecycle & cron scheduling, channel OAuth/publishing, BullMQ consumers |
| **Unified MCP** | `project/36flow-backend/apps/36flow-server/src/core/unified-mcp` | `3002` | Aggregated MCP server (`McpModule`) exposing content, draft-generation, and channel tools |
| **AI Agent Service** | `project/36flow-backend/apps/36flow-ai` | `3010` | Multi-skill agent runtime (`@anthropic-ai/claude-agent-sdk` + local router on `:3456`), streaming planner, media/copy pipelines |
| **Web Frontend** | `project/36flow-web` | `3000` | Next.js 14 App Router UI for Agent Chat, Campaign Studio, Publish Calendar, Draft Box, and Analytics |
| **Agent Reach** | `project/agent-reach` | `3050` | Real-time search & web extraction service (Python CLI + Express bridge) consumed by `AgentReachService` |

---

## Tech Stack

- **Backend**: Node.js (CI: 22, `.nvmrc`: 24), TypeScript, NestJS, Nx, BullMQ, Mongoose (MongoDB), ioredis, Redlock, Zod, `@yikart/nest-mcp`
- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI, Ant Design, Zustand, i18next, Playwright
- **AI & Research**: `@anthropic-ai/claude-agent-sdk` + `@musistudio/claude-code-router`, multi-provider LLM routing (Anthropic / OpenAI / Gemini / DeepSeek compatible), Grok/Veo/Seedance/Volcengine/DashScope media pipelines, Agent-Reach (Python `>= 3.10` + Express)
- **Infrastructure**: Docker Compose, MongoDB (replica set `rs0`), Redis, RustFS (S3-compatible storage), Nginx

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.18` (CI runs `22`; `.nvmrc` pins `24`) & **pnpm** `10.x` (`pnpm@10.33.0`)
- **Docker & Docker Compose** (for MongoDB, Redis, RustFS, Nginx)
- **Python `>= 3.10`** (optional, for `agent-reach`)

### 1. Configure Environment & Service Configs

```bash
# Root Docker env
cp .env.example .env

# Frontend env
cp project/36flow-web/.env.example project/36flow-web/.env.local

# Backend YAML configs (copy and fill in your DB/Redis/S3/LLM credentials)
cp project/36flow-backend/apps/36flow-server/config/config.example.yaml project/36flow-backend/apps/36flow-server/config/config.yaml
cp project/36flow-backend/apps/36flow-ai/config/config.example.yaml project/36flow-backend/apps/36flow-ai/config/config.yaml
```

### 2. Start Infrastructure with Docker

```bash
docker compose up -d
```

This starts MongoDB (`127.0.0.1:27017`, replica set `rs0`), Redis (`127.0.0.1:6379`), RustFS Console (`127.0.0.1:9001`), Nginx HTTP gateway (`127.0.0.1:8080`) & S3 upload proxy (`127.0.0.1:9000`), along with one-shot bootstrap services (`mongodb-rs-init`, `36flow-init`, `rustfs-init`).

### 3. Run Backend Services (Local Dev)

```bash
cd project/36flow-backend
pnpm install

# Terminal 1: AI Agent & Generation Service (port 3010)
pnpm ai:serve

# Terminal 2: Core Server & Unified MCP (port 3002)
pnpm server:serve
```

### 4. Run Web Frontend (Local Dev)

```bash
cd project/36flow-web
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Run Agent Reach Bridge (Optional)

```bash
cd project/agent-reach
cp .env.example .env
pip install -e .        # installs the agent-reach CLI (optional: pip install -e ".[all]")
npm install
npm start               # starts Express bridge on http://localhost:3050
```

---

## Build & Type Checking

```bash
# Backend Nx workspace lint & build (2 apps + 15 libs = 17 projects)
cd project/36flow-backend
pnpm lint
pnpm nx run-many --target=build --nxBail --outputStyle=static

# Frontend typecheck, lint & production build
cd project/36flow-web
pnpm type-check
pnpm lint
pnpm build
```

---

## License

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE).  
Original open-source foundation by **yikart** ([yikart/AiToEarn](https://github.com/yikart/AiToEarn)).
