export interface MediaCreditParams {
  assetType?: 'SINGLE_IMAGE' | 'MULTI_IMAGE' | 'VIDEO' | 'TEXT_ONLY' | string
  mediaModel?: string
  aspectRatio?: string
  resolution?: string
  durationSeconds?: number
  draftQuantity?: number
  imageCount?: number
  videoCount?: number
}

/**
 * Tỷ giá quy đổi 1 Credit gốc (0.01 USD) = 263 VND
 * (Tương ứng 10 USD = 1,000 Credits = 263,000 VND => 1 Ảnh GPT Image 2 = 263 VND)
 */
export const VND_PER_CREDIT = 1

/**
 * Calculates credit cost in VND (1 Credit = 1 VND) for media generation
 * Sourced from AiToEarn + 30% Profit Margin (1 USD = 26,300 VND):
 *
 * 1. Seedance 2.5:
 *    - 480p ($0.0913/s * 1.3): 3,122 credits / giây
 *    - 720p ($0.2052/s * 1.3): 7,016 credits / giây
 *
 * 2. Seedance 2.0 (doubao-seedance-2-0-260128):
 *    - 480p ($0.0627/s * 1.3): 2,143 credits / giây
 *    - 720p ($0.1348/s * 1.3): 4,609 credits / giây
 *    - 1080p ($0.3364/s * 1.3): 11,501 credits / giây
 *    - 4K ($0.6860/s * 1.3): 23,454 credits / giây
 *
 * 3. Seedance 2.0 Fast (doubao-seedance-2-0-fast-260128):
 *    - 480p ($0.0378/s * 1.3): 1,292 credits / giây
 *    - 720p ($0.0813/s * 1.3): 2,780 credits / giây
 *
 * 4. Seedance 2.0 Mini (doubao-seedance-2-0-mini):
 *    - 480p ($0.0125/s * 1.3): 427 credits / giây
 *    - 720p ($0.0270/s * 1.3): 923 credits / giây
 *
 * 5. Grok Video (grok-imagine-video):
 *    - 720p ($0.0800/s * 1.3): 2,735 credits / giây
 *
 * 6. MiniMax H3 (minimax-h3):
 *    - 576p ($0.0100/s * 1.3): 342 credits / giây
 *    - 768p ($0.0200/s * 1.3): 684 credits / giây
 *
 * 7. GPT Image 2 / Gemini Flash Image:
 *    - 1K ($0.01/ảnh * 1.3): 342 credits / ảnh
 *    - 2K ($0.02/ảnh * 1.3): 684 credits / ảnh
 *    - 4K ($0.04/ảnh * 1.3): 1,368 credits / ảnh
 */
export function calculateMediaCredits(params: MediaCreditParams): number {
  if (!params)
    return 0
  const assetType = params.assetType || 'SINGLE_IMAGE'
  if (assetType === 'TEXT_ONLY')
    return 0

  const draftQty = Math.max(1, Math.min(10, params.draftQuantity ?? 1))

  if (assetType === 'VIDEO') {
    const videoCount = Math.max(1, params.videoCount ?? 1)
    const duration = Math.max(1, params.durationSeconds ?? 5)
    const model = (params.mediaModel || 'seedance_2.5').toLowerCase()
    const resolution = (params.resolution || '720p').toLowerCase()

    let ratePerSec = 406 // default seedance_2.5 720p (2,028 credits / 5s)

    if (model.includes('veo')) {
      // Veo-3.1 (1,820 * 1.2 = 2,184 credits / 5s)
      ratePerSec = resolution.includes('1080') ? 650 : 437
    }
    else if (model.includes('fast')) {
      // seedance_2.0_fast (1,430 * 1.2 = 1,716 credits / 5s)
      ratePerSec = resolution.includes('480') ? 230 : 343
    }
    else if (model.includes('seedance') || model.includes('2.5') || model.includes('2-5')) {
      // seedance_2.5 (1,690 * 1.2 = 2,028 credits / 5s)
      if (resolution.includes('480'))
        ratePerSec = 270
      else if (resolution.includes('1080'))
        ratePerSec = 650
      else ratePerSec = 406
    }
    else {
      if (resolution.includes('480'))
        ratePerSec = 270
      else if (resolution.includes('1080'))
        ratePerSec = 650
      else ratePerSec = 406
    }

    const totalCredits = duration * ratePerSec * draftQty * videoCount
    return Math.round(totalCredits)
  }
  else {
    // IMAGE (SINGLE_IMAGE or MULTI_IMAGE)
    const imgCount = Math.max(1, params.imageCount ?? (assetType === 'MULTI_IMAGE' ? 3 : 1))
    const resolution = (params.resolution || '1K').toUpperCase()
    const model = (params.mediaModel || 'gpt-image-2').toLowerCase()

    let costPerImage = 109
    if (model.includes('flare') || model.includes('sunburst')) {
      costPerImage = 140
    }
    else if (model.includes('gemini-3-pro') || model.includes('3-pro')) {
      costPerImage = 109
    }
    else if (model.includes('gemini-3.1') || model.includes('flash')) {
      costPerImage = 78
    }
    else if (model.includes('gpt-image-2')) {
      costPerImage = 109
    }

    if (resolution.includes('2K'))
      costPerImage = Math.round(costPerImage * 1.5)
    else if (resolution.includes('4K'))
      costPerImage = costPerImage * 2

    const totalCredits = costPerImage * imgCount * draftQty
    return Math.round(totalCredits)
  }
}

export const VIDEO_MODEL_OPTIONS = [
  {
    value: 'seedance_2.5',
    label: 'Seedance 2.5 (SOTA Video - 2,028 credits / 5s)',
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'],
    resolutions: [
      { value: '480p', label: '480p (270 credits / giây)', rate: 270 },
      { value: '720p', label: '720p (406 credits / giây)', rate: 406 },
      { value: '1080p', label: '1080p (650 credits / giây)', rate: 650 },
    ],
  },
  {
    value: 'seedance_2.0_fast',
    label: 'Seedance 2.0 Fast (Tốc độ cao - 1,716 credits / 5s)',
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'],
    resolutions: [
      { value: '480p', label: '480p (230 credits / giây)', rate: 230 },
      { value: '720p', label: '720p (343 credits / giây)', rate: 343 },
    ],
  },
  {
    value: 'Veo-3.1',
    label: 'Veo 3.1 (Google Veo - 2,184 credits / 5s)',
    ratios: ['16:9', '9:16', '1:1', '4:3', '3:4'],
    resolutions: [
      { value: '720p', label: '720p (437 credits / giây)', rate: 437 },
      { value: '1080p', label: '1080p (650 credits / giây)', rate: 650 },
    ],
  },
] as const

export const IMAGE_MODEL_OPTIONS = [
  {
    value: 'gpt-image-2',
    label: 'GPT Image 2 (Mặc định - 109 credits / ảnh)',
    ratios: ['1:1', '3:2', '2:3', '4:3', '3:4', '5:4', '4:5', '16:9', '9:16'],
    resolutions: [
      { value: '1K', label: '1K (109 credits / ảnh)', rate: 109 },
      { value: '2K', label: '2K (164 credits / ảnh)', rate: 164 },
      { value: '4K', label: '4K (218 credits / ảnh)', rate: 218 },
    ],
  },
  {
    value: 'gpt-image-2.5-flare',
    label: 'GPT Image 2.5 Flare (140 credits / ảnh)',
    ratios: ['1:1', '3:2', '2:3', '4:3', '3:4', '5:4', '4:5', '16:9', '9:16'],
    resolutions: [
      { value: '1K', label: '1K (140 credits / ảnh)', rate: 140 },
      { value: '2K', label: '2K (210 credits / ảnh)', rate: 210 },
      { value: '4K', label: '4K (280 credits / ảnh)', rate: 280 },
    ],
  },
  {
    value: 'gpt-image-2.5-sunburst',
    label: 'GPT Image 2.5 Sunburst (140 credits / ảnh)',
    ratios: ['1:1', '3:2', '2:3', '4:3', '3:4', '5:4', '4:5', '16:9', '9:16'],
    resolutions: [
      { value: '1K', label: '1K (140 credits / ảnh)', rate: 140 },
      { value: '2K', label: '2K (210 credits / ảnh)', rate: 210 },
      { value: '4K', label: '4K (280 credits / ảnh)', rate: 280 },
    ],
  },
  {
    value: 'gemini-3-pro-image-preview',
    label: 'Gemini 3 Pro Image Preview (109 credits / ảnh)',
    ratios: ['1:1', '3:2', '2:3', '4:3', '3:4', '5:4', '4:5', '16:9', '9:16'],
    resolutions: [
      { value: '1K', label: '1K (109 credits / ảnh)', rate: 109 },
      { value: '2K', label: '2K (164 credits / ảnh)', rate: 164 },
      { value: '4K', label: '4K (218 credits / ảnh)', rate: 218 },
    ],
  },
  {
    value: 'gemini-3.1-flash-image-preview',
    label: 'Gemini 3.1 Flash Image Preview (78 credits / ảnh)',
    ratios: ['1:1', '3:2', '2:3', '4:3', '3:4', '5:4', '4:5', '16:9', '9:16'],
    resolutions: [
      { value: '1K', label: '1K (78 credits / ảnh)', rate: 78 },
      { value: '2K', label: '2K (117 credits / ảnh)', rate: 117 },
      { value: '4K', label: '4K (156 credits / ảnh)', rate: 156 },
    ],
  },
] as const

/**
 * Calculates total cost in VND for a milestone considering platform overrides when present.
 */
export function calculateMilestoneTotalCredits(milestone: any): number {
  if (!milestone)
    return 0
  const overrides = milestone.platformOverrides
  if (overrides && typeof overrides === 'object' && Object.keys(overrides).length > 0) {
    let sum = 0
    for (const key of Object.keys(overrides)) {
      const ov = overrides[key]
      if (ov) {
        sum += calculateMediaCredits(ov)
      }
    }
    if (sum > 0)
      return Math.round(sum)
  }
  return calculateMediaCredits(milestone)
}
