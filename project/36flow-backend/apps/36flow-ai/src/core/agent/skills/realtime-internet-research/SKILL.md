---
name: realtime-internet-research
description: Real-time internet trend & news research skill via Agent Reach Engine. Searches RSS Feeds (VNExpress, HackerNews, TechCrunch, Dev.to...), Exa AI Search, Reddit discussions, YouTube video trends, Bilibili videos, V2EX tech topics, GitHub repos, and extracts full Markdown articles via Jina Web Reader.
---

# Real-Time Internet & News Research Skill (`realtime-internet-research`)

Enables the AI Agent to perform live, real-time internet searches, RSS feed monitoring, and deep article reading before drafting social posts, news summaries, or campaign plans.

## 🛠️ Available Research Tools

When this skill is loaded, the Agent has access to:
1. `searchAgentReach(platform, query)`: Search real-time trends & news on:
   - `rss`: RSS News Feeds (VNExpress, HackerNews, TechCrunch, Dev.to, BBC...)
   - `exa`: Exa AI Neural Web Search for deep technical & industry topics
   - `reddit`: Reddit hot community discussions
   - `youtube`: YouTube video trends
   - `bilibili`: Bilibili videos
   - `v2ex`: V2EX tech discussions
   - `github`: GitHub repository search
2. `readAgentReachWeb(url)`: Read any article URL and convert to full Markdown using Jina Web Reader.

## 📋 Research Workflow

1. **Identify User Topic**: Extract key search terms, industry keywords, or domain URLs from the user's prompt.
2. **Execute Research**:
   - For news & trending topics: Call `searchAgentReach(platform: "rss", query: topic)`.
   - For deep domain / AI search: Call `searchAgentReach(platform: "exa", query: topic)`.
   - For community discussions: Call `searchAgentReach(platform: "reddit", query: topic)`.
3. **Deep Article Extraction**: If a relevant article URL is discovered, call `readAgentReachWeb(url)` to read the full Markdown content.
4. **Synthesize & Cite**: Incorporate real facts, news dates, key quotes, and insights into your generated post while maintaining authentic brand tone.
