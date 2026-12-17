---
name: brand-guidelines
description: Applies a user's brand guidelines (brand DNA, tone of voice, copy style, visual identity, target audience, allowed/prohibited words) to ALL generated marketing content, campaign plans, captions, and ad copy. Use whenever brand context (brandDna, toneOfVoice, copyStyle, targetAudience, colors, allowedWords, prohibitedWords) is present in the input, or when the user asks for brand-consistent content, mentions "brand" / "thương hiệu", or names a specific brand in chat. When no brand context is provided in the input, first call the brands MCP tools (listBrands / getDefaultBrand / getBrandByName / getBrandById) to fetch the user's default brand automatically, or the specific brand the user named; if no brand exists, proceed without brand context. Ensures every post sounds, looks, and feels like the same brand across every platform.
---

# Brand Guidelines Skill (`brand-guidelines`)

Applies the brand's written identity to all generated content so every post is recognizably "on-brand" across platforms, campaigns, and channels.

## When to Apply (MANDATORY)

Apply this skill whenever any of the following is present:

1. The input contains a `brand` object or `brandId` with brand fields (`name`, `tagline`, `description`, `toneOfVoice`, `copyStyle`, `targetAudience`, `colors`, `allowedWords`, `prohibitedWords`, `brandDna`, `visualIdentity`).
2. The user explicitly says "use my brand", "brand", "thương hiệu", or references brand identity, brand voice, or brand tone.
3. You are generating campaign plans, daily milestones, captions, or ad copy for an account that has `useBrand` enabled.
4. The user names a specific brand in chat (by name or ID) and expects content to follow that brand.

If no brand context is provided and the user does not mention any brand, skip this skill and use the default copywriting rules.

## Resolving Brand Context (MANDATORY)

If the input does NOT already contain a `brand` object or `brandId`, fetch the brand yourself using the `brands` MCP server tools BEFORE writing any content:

1. **User names a specific brand in chat** → call `getBrandByName` with the brand name (or `getBrandById` with the brand ID if you already have it) to load that brand's guidelines. If the tool reports "Brand not found", ask the user which brand they mean or proceed with default copywriting rules.
2. **User does NOT name any brand, but asks for brand-consistent content** → call `getDefaultBrand` to load the user's default brand automatically.
3. **If you are unsure whether the user has any brand** → call `listBrands` first; if the list is empty, proceed without brand context.

Use the returned brand fields (name, toneOfVoice, copyStyle, targetAudience, colors, allowedWords, prohibitedWords, brandDna, visualIdentity) as the `brand` context for all rules below. Never skip the fetch and never invent brand details.

## Brand Input Fields Reference

| Field | Meaning |
|---|---|
| `name` | Brand name. ALWAYS use the correct brand name; never misspell it. |
| `tagline` | Short slogan. Use it in key posts, CTA lines, or video endings. |
| `description` | One-paragraph brand overview. Use for context, never copy verbatim. |
| `toneOfVoice` | e.g. "friendly", "professional", "playful", "luxury", "authoritative". Dictates the emotional tone of every sentence. |
| `copyStyle` | e.g. "short & punchy", "story-driven", "technical", "humorous". Dictates structure and vocabulary. |
| `targetAudience` | Who the brand speaks to. Adjust vocabulary, references, and examples to match. |
| `colors` / `visualIdentity` | Brand palette and visual rules. Use for image prompts and visual consistency. |
| `allowedWords` | Words that MUST be included where natural. |
| `prohibitedWords` | Words that MUST NEVER appear in any content. |
| `brandDna` | `vision`, `mission`, `values`, `positioning`, `personality`. Anchors the brand's deeper identity. |

## Enforcement Rules

### 1. Tone & Voice Consistency
- Every sentence MUST match `toneOfVoice`. If tone is "playful", never write corporate-sounding copy; if "professional", never write slangy copy.
- Carry the brand personality from `brandDna.personality` and `brandDna.values` through every post.

### 2. Prohibited & Allowed Words
- **NEVER** use any word in `prohibitedWords` — this is a hard rule, no exceptions.
- Weave `allowedWords` into content naturally where the message supports it; never force awkward keyword stuffing.

### 3. Language & Audience
- Speak to `targetAudience` directly: use their vocabulary, examples, and pain points.
- If the audience is Vietnamese and no other language is requested, write in Vietnamese with the brand's tone.

### 4. Visual Consistency
- When generating image/visual prompts, reference `colors`, `visualIdentity.colorPalette`, and `visualIdentity.typography` so visuals match the brand.
- Keep the brand `logo`/`logoUrl` prominent in any brand showcase posts.

### 5. Brand DNA Anchoring
- Position the brand per `brandDna.positioning` (e.g. "premium", "budget", "innovative") in every post.
- When sharing value/education, frame it through `brandDna.mission` and `brandDna.values`.

## Execution Checklist
1. Read all provided brand fields before writing anything.
2. Write every post/caption/campaign milestone in the brand's tone and copy style.
3. Ban all `prohibitedWords`; include `allowedWords` naturally.
4. Tailor vocabulary and examples to `targetAudience`.
5. Use brand colors/typography in any visual prompt.
6. Keep the brand name, tagline, and DNA consistent everywhere.
7. If brand context is absent, fall back to the default `social-copywriter` rules without mentioning this skill.
