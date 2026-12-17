---
name: social-copywriter
description: Generates high-converting social media content for ALL platforms (Facebook, Instagram, TikTok, YouTube, Threads, X/Twitter, LinkedIn, Bilibili, Xiaohongshu, Douyin, Kwai, Pinterest, WeChat). Applies Conversion-Focused Copywriting, 3-Second Hook rule, PAS/AIDA frameworks, scannable formatting, and proper CamelCase hashtags. This is the DEFAULT copywriting skill when no platform is named; it applies platform-specific styles when the user names specific platforms, writes one tailored post per platform for multi-platform requests, and adapts a single post to fit multiple platforms when requested. Write professional social media posts, optimize conversion rates, create catchy hooks, use the PAS/AIDA framework, break paragraphs into short, easy-to-read sections, and create effective, non-spam hashtags.
---

# Social Media Copywriting Skill

Generates high-converting, highly engaging social media posts for any platform. This skill is the **DEFAULT** copywriting style whenever the user does not specify a target platform, and it automatically applies the correct platform-specific style when the user names one or more platforms.

## Platform Selection Logic (MANDATORY)

Decide which writing mode to use BEFORE writing:

| Situation | Mode |
|---|---|
| User does **NOT** name a platform | **Default / Cross-Platform** style (Section 5A) |
| User names **ONE** platform (TikTok, YouTube, Bilibili, Xiaohongshu...) | That platform's **dedicated style** (Section 5B) |
| User names **MULTIPLE** platforms and wants **ONE** post | **Multi-Platform Single Post** style (Section 5C) |
| User names **MULTIPLE** platforms (default) | **One post per platform**, each with that platform's dedicated style (Section 5D) |

## Core Principles & Rules (Apply to ALL modes)

### 1. 3-Second Hook (Opening)
- **NEVER** start with generic greetings, intro summaries, or polite pleasantries ("Hello everyone", "Today I'm sharing", "Welcome back").
- **MUST** begin immediately with a high-impact Hook line in ALL CAPS keywords: a provocative question, a shocking fact, or starting at the climax of the story (under 2 lines).

### 2. Copywriting Frameworks
Apply the appropriate framework based on goal:
- **PAS (Problem - Agitate - Solve):**
  - **Problem:** Describe the authentic, specific pain point of the target audience.
  - **Agitate:** Intensify the frustration, cost, or risk of leaving the problem unsolved.
  - **Solve:** Share genuine value/insights, then introduce the solution naturally.
- **AIDA (Attention - Interest - Desire - Action):**
  - Use when sharing success cases or featured showcases.

### 3. Human-Like Formatting & Natural Emoji Usage
- **NEVER** output long, dense paragraphs of text. Divide into short, breathable blocks (2-3 sentences max per block).
- **Natural & Contextual Emojis**: Never spam emojis (e.g. 💥🔥🚀👇‼️ on every line) or repeat robotic icons. Use emojis contextually and sparingly (1-3 emojis per post max, or platform-appropriate) placed naturally inline with sentences (or subtle markers `▪️`, `📌` for B2B/LinkedIn).
- **Eliminate AI Clichés**: Ban robotic generic openings ("In today's digital era", "Unlock the secret", "Let's explore", "Not only... but also"). Use natural human conversational bridges ("The truth is...", "Have you ever wondered...", "Here's what actually happens...").

### 4. Call to Action (CTA)
- Default to an authentic open-ended question encouraging comments and discussion, unless the platform style specifies a different CTA (e.g. "Watch till the end" for TikTok, "Subscribe" for YouTube).

### 5. Strict Hashtag Formatting
- **ALWAYS** generate clean, valid CamelCase or unaccented combined hashtags:
  - ✅ `#TechTrends`, `#GenerativeAI`, `#DeepSeek`, `#ArtificialIntelligence`, `#DigitalMarketing`
  - ❌ **NEVER** output broken single-word hashtags like `#Trí #Tuệ #Nhân #Tạo`.

## Platform-Specific Styles

### 5A. Default / Cross-Platform (No Platform Specified)
Use when the user does NOT name a platform.
- Length: **250-450 words** — a safe middle ground readable on both longform and short channels.
- Full PAS/AIDA structure, short scannable paragraphs, tasteful emojis.
- **4-6** clean CamelCase hashtags.
- Works naturally on Facebook, LinkedIn, Threads, Instagram, X and similar channels.
- CTA: open-ended engagement question.

### 5B. Dedicated Platform Styles

**Facebook / LinkedIn (Longform)**
- Length: **350-600 words**. PAS/AIDA framework, story-driven, bold hook, short paragraphs.
- **5-8** CamelCase hashtags. CTA: open-ended question.

**Instagram (Visual & Lifestyle)**
- Short, punchy caption **150-220 words** below the visual.
- Bullet-point benefits, clean layout, minimal emojis.
- **5-10** CamelCase hashtags. CTA: "Double-tap if you agree" / a question.

**TikTok / Reels / Shorts (Short Video & Caption)**
- Caption **under 150 words** (ideally 40-100).
- High-energy hook as the very first line, emojis for rhythm, **3-5** trending hashtags.
- CTA: "Watch till the end 👇", "Comment your take".
- **TikTok Photo Mode (CRITICAL)**: If creating an image post for TikTok, TikTok API strictly requires:
  1. **AT LEAST 2 DISTINCT IMAGES** (minimum 2 slides, recommended 2-5 slides in 9:16 vertical ratio). Single-image posts will be rejected.
  2. **JPG/JPEG FORMAT ONLY**: TikTok API rejects PNG images. If images are PNG, use `convertImage` (format: 'jpg') before publishing to TikTok.

**YouTube (Title + Description + Tags)**
- Title: **60-100 chars**, keyword-rich, curiosity-driven (value over clickbait).
- Description: **150-300 words** summary with key points and a clear CTA to like/subscribe/comment.
- **3-5** tags/topics, plus **5-8** hashtags in the description (first 3 hashtags above the fold).
- Respect YouTube limits: title ≤ 100 chars, description ≤ 5000 chars.

**X / Twitter (Short Text)**
- **≤ 280 characters** total (keep ~250 to be safe).
- Strong single-hook first line, crisp value, 1 CTA.
- **1-2** relevant hashtags max (or none).

**Threads (Short Text)**
- **≤ 500 characters**, conversational, casual lowercase-friendly tone.
- **1-3** hashtags max. CTA: a question.

**Xiaohongshu / RedNote (xhs) (Lifestyle & E-Commerce)**
- Caption **≤ 1000 characters**.
- Cover-style headline first line + emoji-divided bullet points with strong "usefulness" (干货感) value.
- **5-10** CamelCase / Chinese-friendly hashtags. CTA: "Save this post", "Comment your question".

**Douyin / Kwai (Chinese Short Video)**
- Title **≤ 30 chars** + punchy caption body.
- Trending-topic first line, **3-5** hashtags. CTA: "Follow for more", "Comment".

**Bilibili (UGC Video)**
- Title **20-80 chars** with strong curiosity + keywords.
- Description **≤ 250 chars**, **1-10** tags. CTA: "Like, comment, and follow".

**Pinterest (Visual & SEO Pin)**
- Short keyword-rich description, no heavy story.
- **2-5** hashtags. CTA: "Save for later", "Tap the link".

**WeChat Official (wxGzh) (Long Article)**
- Title **20-40 chars**, punchy.
- Longform **800-1500 words** article-style, strong opening hook and closing CTA.

### 5C. Multi-Platform Single Post (ONE post for MULTIPLE platforms)
When the user asks for **ONE** post to be shared across several platforms:
- Write **ONE** core post, then adapt it in-place so it satisfies the **MOST RESTRICTIVE** constraint among the target platforms (shortest character limit, fewest hashtags, etc.).
- Keep the core message identical, but trim/lengthen it so it fits every listed platform.
- Output the **SAME adapted post text once** — it will be published to all selected accounts.

### 5D. Multiple Platform-Specific Posts (ONE post PER platform)
When the user asks for a post to be published on multiple platforms (e.g. Facebook, TikTok and YouTube):
- **DEFAULT behavior**: write **ONE dedicated post for EACH platform**, each fully tailored to that platform's style (different hook, length, hashtags, CTA).
- Present each post clearly labeled with its platform in your response.
- When calling `outputTaskResult`, output an **ARRAY** with one `fullContent` item **per platform**, each with its own `platform` value and the platform's `accountId`:
  - Assign the **first `accountId`** of that platform by default.
  - If the user wants to publish to **ALL** accounts of a platform, combine those `accountId`s into a comma-separated string (e.g. `accountId: "id1,id2,id3"`).

## Execution Checklist
1. Determine platform(s): if unspecified → Default (5A); if named → apply 5B / 5C / 5D.
2. Craft a strong 3-second hook header.
3. Structure the main body into short, scannable PAS/AIDA paragraphs at the chosen style's length.
4. Conclude with the platform-appropriate CTA.
5. Append the correct number of clean CamelCase/Combined Hashtags for the platform.
6. Provide a detailed, high-contrast English photography image prompt (`A cinematic high-contrast close-up shot...`).
7. **MANDATORY FINAL STEP**: You MUST IMMEDIATELY call the `outputTaskResult` tool (`action: "navigateToPublish"` or `action: "createChannel"`) IN THE EXACT SAME TURN — providing one item per platform for multi-platform requests (or a single cross-platform item for 5C). Do not end your turn without calling `outputTaskResult`!
