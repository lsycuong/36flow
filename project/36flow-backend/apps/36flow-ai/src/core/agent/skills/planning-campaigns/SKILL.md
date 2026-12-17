---
name: planning-campaigns
description: Multi-channel social media campaign planning & account nurturing skill. Generates structured short-term or multi-month content matrices (7 to 365 days, e.g. 7, 14, 30, 60, 90, 180, 365 days), daily milestones, topic ideas, copywriting frameworks (PAS/AIDA), and asset allocations (Single Image, Multi-Image, Short Video) based on scraped website data, product details, and target marketing objectives. Builds automated marketing channel-nurturing campaign matrices for any requested duration (from several days up to 12 months) with AI.
---

# Automated Campaign & Channel Nurturing Skill (`planning-campaigns`)

Generates structured, conversion-driven social media marketing campaign plans and channel-nurturing matrices for platforms like Facebook, TikTok, Instagram, Threads, and YouTube for short-term (7-15 days), medium-term (30-60 days), or long-term multi-month schedules (90, 180, 365 days). Campaigns are NOT restricted to 30 days.

## 🔄 Phased Batching Architecture (15 Days Per Batch)

When generating long-term multi-month campaigns (e.g., 30, 60, 90, 180, 365 days):
1. **15-Day Initial Batch Generation**: To guarantee peak content quality, high topical relevance, and prevent AI context truncation, the system generates campaign milestones in **phased batches of 15 days per batch**.
2. **Automated Rolling Extension**: As the campaign nears the end of its active 15-day phase, the system automatically generates and appends the next 15-day batch until the complete target duration is fulfilled.
3. **User Clarification & Explanation**: If the user inquires why a long campaign initially displays 15 days of content in the draft preview, explain clearly:
   - *"The system automatically breaks down long-term campaigns into overlapping 15-day cycles to ensure optimal content quality and alignment with emerging trends, while also making it easy for you to manage your credit budget. The system automatically renews the next 15-day cycle before the current one concludes, ensuring seamless continuity."*

## ⚠️ MANDATORY PRE-PLANNING STEP (Execute Before Generating Any Content)

### Step 0: Crawl the Website (REQUIRED if websiteUrl is provided)

> **CRITICAL**: If a `websiteUrl` is provided in the campaign request, you MUST call `fetchWebPage` to crawl it BEFORE generating any milestones.

1. Call `fetchWebPage(url: websiteUrl)` to extract: product name, features, value propositions, target audience, pricing, and brand tone.
2. If the main page returns partial/empty content, also try crawling subpages: `/features`, `/pricing`, `/about`, `/products`.
3. Extract from the crawl result:
   - **Product/Brand name** (e.g., "nextsub.pro", "NextSub", "AI Tools Pro")
   - **Key features** (3-5 bullet points)
   - **Target audience** (who the product is for)
   - **Core value proposition** (the main problem it solves)
4. Use ALL of this real information when writing topics and briefs.

**ABSOLUTELY FORBIDDEN:**
- Using generic placeholder names like `"Brand"`, `"Product"`, `"Company"` in topics or briefs.
- Generating topics/briefs without first crawling the website if `websiteUrl` was given.
- Fabricating product features that were not found on the website.

If `fetchWebPage` fails completely (network error), explicitly state so and generate content using the provided `productDetails` field instead. Never silently fall back to "Brand" placeholders.

---

## Core Strategy & Objective Framework

### 1. Objective Distribution Ratios
- **ENGAGEMENT Objective (80% Nurturing / 20% Soft Sell):**
  - Focus on educating target audience, sharing high-value practical tips, storytelling, viral industry trends, and authentic engagement hooks.
  - Avoid direct product selling. Build trust and community follower base.
- **BRANDING Objective (70% Brand Positioning / 30% Engagement):**
  - Direct showcases of unique selling points (USP), product features, customer case studies, competitive advantages, and usage tutorials.
- **HYBRID Objective (50% Engagement / 50% Conversion):**
  - Balanced mix of value-driven engagement topics and subtle product placement.

### 2. Asset Allocation & Format Selection
- **ALL (Default Mix):** 40% SINGLE_IMAGE, 30% MULTI_IMAGE, 30% VIDEO.
- **IMAGE_ONLY (User Preference):** 100% Image-based posts (AI dynamically chooses SINGLE_IMAGE vs MULTI_IMAGE based on topic depth). No VIDEO generated.
- **VIDEO_ONLY (User Preference):** 100% Video posts (`assetType: "VIDEO"` with videoCount=1). No images generated.

### 3. Post Frequency Options & Intent Recognition (`postsPerDay`)
- **User Intent Detection**: Always detect user instructions regarding post volume (e.g. "đăng 2 bài/ngày", "3 bài một ngày", "post 2 times daily", "tăng tần suất đăng").
- **Dynamic 1-3 Posts/Day Arrangement**:
  - If user requests 1, 2, or 3 posts per day: strictly honor that request (`1`, `2`, or `3`).
  - If user specifies a range: `12` (1-2 posts/day), `23` (2-3 posts/day).
  - If user DOES NOT specify frequency or requests flexible pacing (`postsPerDay = 0` or unspecified): DO NOT default to 1 post/day! Instead, let AI dynamically calculate and vary between 1 to 3 posts per day throughout the campaign (e.g. Day 1: 2 posts for kickoff, Day 2: 1 post, Day 3: 3 posts during peak interest, etc.).
- **Multi-Post Scheduling Rules for Same Day & Across Days**:
  - **ABSOLUTELY NO HARDCODED OR REPEATING TIMES**: When generating milestones across multiple days, you (the AI) MUST dynamically vary post times across peak audience windows for each day and slot. STRICTLY FORBIDDEN to copy identical times (like 08:30, 13:30, 19:30) day after day. Naturally disperse the minutes and hours (e.g., Day 1: 07:50, 12:15, 20:30; Day 2: 09:05, 14:40, 19:25; Day 3: 08:35, 13:20, 21:10).
  - Each milestone on the same day MUST cover a different sub-topic/angle (e.g., Morning: Tips/Value, Noon: Product Highlight, Evening: Storytelling/Engagement) to avoid audience fatigue.
  - **Diverse Aspect Ratios**: Intelligently assign varied aspect ratios (`9:16`, `4:5`, `1:1`, `16:9`, `3:4`) tailored to the topic and channel. Do NOT default all to 1:1.
  - **TikTok Constraints**: If connected to TikTok and post uses images, `assetType` MUST be `MULTI_IMAGE` with `imageCount >= 2` (minimum 2 images required by TikTok API).

### 4. Execution Requirements
1. **Never Output Generic Topics:** Avoid superficial names like "Product introduction" or "Main feature". ALWAYS craft specific, magnetic topics (e.g., *"3 Common Title-Writing Mistakes That Kill Engagement on 90% of Posts"*). Use the REAL brand/product name from the crawl.
2. **Website & Product Context Integration:** Leverage scraped URL content and product details to weave real brand value into every daily brief.
3. **Structured Daily Milestones:** Output exact post times (e.g., "12:30", "19:00"), day numbers, topic names, brief guidelines, content type (`SHORT_FORM`, `LONG_FORM`, `STORYTELLING`, `DIRECT_PRODUCT_SALES`), and asset type.

