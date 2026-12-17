# 36Flow — Autonomous AI Marketing & Campaign Agent

An end-to-end **Autonomous AI Campaign & Content Agent** platform for planning multi-channel marketing campaigns, generating brand-consistent copy and media, orchestrating agent workflows via MCP, and publishing across social channels.

> **Upstream Attribution & License**  
> This repository is a customized fork and architectural extension of the open-source **[yikart/AiToEarn](https://github.com/yikart/AiToEarn)** (later **[36Flow](https://github.com/yikart/36Flow)**) project, licensed under the **MIT License**, and integrates **[Agent-Reach](https://github.com/Panniantong/Agent-Reach)** (MIT License) for real-time internet research. See [LICENSE](./LICENSE) for full license terms.

---

## Core Capabilities

- **Autonomous Campaign Planning**: Generates multi-day / rolling-phase campaign roadmaps (`CampaignsModule` + `CampaignCronScheduler`) with audience objectives, posting cadence, asset allocation (`TEXT_ONLY`, `SINGLE_IMAGE`, `MULTI_IMAGE`, `VIDEO`), and automated scheduling.
- **Multi-Agent Content & Media Generation**: Orchestrates specialized agent skills (`planning-campaigns`, `social-copywriter`, `brand-guidelines`, `generating-images`, `generating-videos`, `editing-videos`, `analyzing-videos`, `realtime-internet-research`) to produce platform-adapted copy, visuals, and short-form videos.
- **Brand Context (Brand DNA)**: Injects brand voice, tone, positioning, and allowed/prohibited vocabulary across campaign planners, copywriters, and automated comment-reply agents (`BrandsModule`, `BrandsMcpModule`).
- **Multi-Channel Publishing & Engagement**: Unified OAuth/relay channel management, scheduled publishing flows, direct publishing, analytics, and AI comment-reply automation (`ChannelsModule`, `PublishModule`, `EngagementReplyConsumer`).
- **MCP Server Integration (`unified-mcp`)**: Exposes campaign, brand, content, draft-generation, and channel-publishing capabilities over the Model Context Protocol (`UnifiedMcpModule`, `ChannelsMcpModule`, `ContentMcpModule`, `BrandsMcpModule`, `CampaignsMcpModule`) for seamless integration with agent runtimes and external AI clients.
- **Real-Time Web & Social Research (`agent-reach`)**: Multi-backend internet research service (Exa, RSS, Jina Reader, YouTube, Reddit, GitHub, Bilibili, V2EX) providing live trend and competitor context during campaign planning.

---

## System Architecture

```text
36flow/
├── project/
│   ├── 36flow-backend/          # Nx monorepo (NestJS + TypeScript)
│   │   ├── apps/
│   │   │   ├── 36flow-server/   # Core API, Campaigns, Channels, Brands, Cron, Unified MCP
│   │   │   └── 36flow-ai/       # AI Agent Runtime, Skills Engine, Media/Copy/Reply Services
│   │   └── libs/                # Shared MongoDB, Redis, Redlock, BullMQ, Auth, S3/OSS, MCP libs
│   ├── 36flow-web/              # Next.js 14 (App Router) Web App & Campaign Studio UI
│   └── agent-reach/             # Python CLI + Express bridge for real-time internet research
├── nginx/                       # Reverse proxy & CORS routing config
├── scripts/                     # Infrastructure bootstrap & optional SMTP auth service
└── docker-compose.yml           # Local infrastructure stack (MongoDB ReplicaSet, Redis, RustFS, Nginx)
```

### Key Backend Modules

| Component | Path | Responsibility |
|---|---|---|
| **Core Server** | `project/36flow-backend/apps/36flow-server` | REST API, campaign lifecycle & cron scheduling, channel OAuth/publishing, BullMQ consumers |
| **Unified MCP** | `apps/36flow-server/src/core/unified-mcp` | Aggregated MCP server (`McpModule`) exposing content, draft-generation, and channel tools |
| **AI Agent Service** | `project/36flow-backend/apps/36flow-ai` | Multi-skill agent execution, streaming campaign planner, copywriting, image/video pipelines, comment reply |
| **Web Frontend** | `project/36flow-web` | Next.js 14 App Router UI for Agent Chat, Campaign Studio, Brand DNA, Draft Box, and Analytics |
| **Agent Reach** | `project/agent-reach` | Real-time search & web extraction service consumed by the AI agent |

---

## Tech Stack

- **Backend**: Node.js 20+, TypeScript, NestJS, Nx, BullMQ, Mongoose (MongoDB), ioredis, Redlock, Zod, `@yikart/nest-mcp`
- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Radix UI, Zustand, i18next, Playwright
- **AI & Research**: Multi-provider LLM routing (OpenAI / Anthropic / Gemini compatible), Grok/Veo/Seedance video & GPT/Gemini image pipelines, Agent-Reach (Python + Express)
- **Infrastructure**: Docker Compose, MongoDB (replica set `rs0`), Redis, RustFS (S3-compatible storage), Nginx

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.18` & **pnpm** `10.x`
- **Docker & Docker Compose** (for MongoDB, Redis, RustFS, Nginx)
- **Python 3.11+** (optional, for `agent-reach`)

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

This starts MongoDB (`127.0.0.1:27017`, replica set `rs0`), Redis (`127.0.0.1:6379`), RustFS S3 storage (`127.0.0.1:9001`), and Nginx (`127.0.0.1:8080`).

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
npm install
npm start
```

---

## Build & Type Checking

```bash
# Backend Nx workspace build (type-checks & compiles all 17 apps and libs)
cd project/36flow-backend
pnpm nx run-many --target=build --all

# Frontend typecheck & production build
cd project/36flow-web
pnpm type-check
pnpm build
```

---

## License

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE).  
Original open-source foundation by **yikart** ([AiToEarn / 36Flow](https://github.com/yikart/36Flow)).
