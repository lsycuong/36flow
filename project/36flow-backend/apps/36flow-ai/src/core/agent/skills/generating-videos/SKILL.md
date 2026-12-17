---
name: generating-videos
description: Generates videos using AI video models (default: seedance_2.5). Supported: seedance_2.5, seedance_2.0_fast, Veo-3.1. AI视频生成、文生视频、图生视频。
---

# Video Generation

Generates videos using AI Video Generation Models (default: `seedance_2.5`).

## Model Selection Strategy

- Default model: `seedance_2.5`
- Supported models:
  * `seedance_2.5`: SOTA Flagship video model (2,028 credits / 5s)
  * `seedance_2.0_fast`: High-speed video model (1,716 credits / 5s)
  * `Veo-3.1`: Google Gemini high quality cinematic video model (2,184 credits / 5s)

| Scenario | Use Model | Reason |
|----------|-----------|--------|
| Flagship video quality (Default) | `seedance_2.5` | SOTA quality, high temporal consistency |
| Fast generation | `seedance_2.0_fast` | Quick turnaround and lower cost |
| Gemini cinematic visuals | `Veo-3.1` | Google cinematic camera motions |
| Video >15s | Generate multiple clips, then load `editing-videos` to concatenate | Single shot limit |

## Language Rule

Video prompts MUST follow the user's language. If the user writes in Vietnamese, generate Vietnamese prompts; if in English, generate English prompts. If the user explicitly requests a specific language, use that language.

## Parameters

| Parameter | Values | Default | Description |
|-----------|--------|---------|-------------|
| `model` | `seedance_2.5`, `seedance_2.0_fast`, `Veo-3.1` | `seedance_2.5` | Video generation model name |
| `duration` | 4-15 | 5 | Video duration in seconds |
| `resolution` | `480p`, `720p`, `1080p` | `720p` | Video resolution |
| `aspectRatio` | `1:1`, `16:9`, `9:16`, `4:3`, `3:4`, `21:9` | `9:16` | Video aspect ratio |
| `imageUrl` | URL | none | Reference image URL for image-to-video |

## Workflow

1. Call `generateVideoWithGrok` with prompt and optional parameters.
2. Poll `getGrokVideoStatus` every 30 seconds.
3. Maximum wait: 5 minutes.
4. Save completed output to draft unless the user explicitly asks for media library only.

## Prompt Structure

`[Subject & Background] + [Action] + [Style] + [Camera] + [Atmosphere] + [Audio]`

### Subject & Background

Specify the main focus and environmental context.

Examples:
- "A young woman with long black hair wearing a red dress"
- "White concrete apartment building with organic shapes and lush greenery"

### Action

Describe what the subject is doing.

Examples:
- "walks slowly towards the camera"
- "transforms from liquid to solid"

### Style

Add aesthetic direction.

Examples:
- Film noir
- Surrealism
- Cyberpunk
- 3D cartoon animation
- Cinematic documentary

### Camera

Describe movement and framing.

Examples:
- "slow dolly-in"
- "handheld tracking shot"
- "close-up with shallow depth of field"

### Atmosphere

Describe lighting, color, mood, and setting.

Examples:
- "warm sunset lighting"
- "misty morning atmosphere"
- "high contrast studio lighting"

### Audio

Include useful audio cues when relevant.

Examples:
- "soft ambient city sounds"
- "gentle piano music"
- "footsteps on wet pavement"

## Aspect Ratio Guidance

| Platform / Use | Aspect Ratio |
|----------------|--------------|
| TikTok, Reels, Shorts, mobile social video | `9:16` |
| YouTube landscape, website hero, presentation | `16:9` |
| Profile or square feed asset | `1:1` |
| Portrait-style content | `3:4` or `2:3` |
| Landscape social feed | `4:3` or `3:2` |

## Long Video Strategy

For videos longer than 15 seconds:

1. Split the video into independent 15-second-or-shorter segments.
2. Generate each segment with `generateVideoWithGrok`.
3. Poll every task until complete.
4. Load `editing-videos`.
5. Use the video editing tool to concatenate the completed segments.

Keep prompts visually consistent across segments by repeating subject, style, lighting, camera language, and environment details.
