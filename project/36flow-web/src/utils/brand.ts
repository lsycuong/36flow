import type { BrandVo } from '@/api/brand/brand.types'

/**
 * 将品牌信息构造成一段结构化的指令文本，供 AI 内容生成时注入到提示词中。
 * 返回空字符串表示没有品牌上下文。
 */
export function buildBrandContextText(brand: BrandVo | null | undefined): string {
  if (!brand) {
    return ''
  }

  const lines: string[] = []
  lines.push(`[Brand Context] Brand name: ${brand.name}`)

  if (brand.tagline) {
    lines.push(`Tagline: ${brand.tagline}`)
  }
  if (brand.description) {
    lines.push(`Brand description: ${brand.description}`)
  }
  if (brand.toneOfVoice) {
    lines.push(`Tone of voice: ${brand.toneOfVoice}`)
  }
  if (brand.copyStyle) {
    lines.push(`Copy style: ${brand.copyStyle}`)
  }
  if (brand.targetAudience) {
    lines.push(`Target audience: ${brand.targetAudience}`)
  }
  if (brand.colors?.length) {
    lines.push(`Brand colors: ${brand.colors.join(', ')}`)
  }
  if (brand.allowedWords?.length) {
    lines.push(`Allowed words to use: ${brand.allowedWords.join(', ')}`)
  }
  if (brand.prohibitedWords?.length) {
    lines.push(`Prohibited words to avoid: ${brand.prohibitedWords.join(', ')}`)
  }

  const dna = brand.brandDna
  if (dna) {
    if (dna.vision) {
      lines.push(`Brand vision: ${dna.vision}`)
    }
    if (dna.mission) {
      lines.push(`Brand mission: ${dna.mission}`)
    }
    if (dna.positioning) {
      lines.push(`Brand positioning: ${dna.positioning}`)
    }
    if (dna.personality) {
      lines.push(`Brand personality: ${dna.personality}`)
    }
    if (dna.values?.length) {
      lines.push(`Brand core values: ${dna.values.join(', ')}`)
    }
  }

  const visualIdentity = brand.visualIdentity
  if (visualIdentity) {
    if (visualIdentity.colorPalette?.length) {
      lines.push(`Visual color palette: ${visualIdentity.colorPalette.join(', ')}`)
    }
    if (visualIdentity.typography) {
      lines.push(`Typography: ${visualIdentity.typography}`)
    }
  }

  if (brand.websiteUrl) {
    lines.push(`Website: ${brand.websiteUrl}`)
  }

  lines.push('Please align the generated content with the above brand identity (voice, tone, wording, colors and message).')

  return lines.join('\n')
}

/**
 * 将品牌上下文拼接到提示词前部。
 * 若提示词已包含品牌上下文（以 [Brand Context] 开头）则不重复拼接。
 */
export function buildPromptWithBrand(
  prompt: string,
  brand: BrandVo | null | undefined,
): string {
  if (!prompt || prompt.startsWith('[Brand Context]')) {
    return prompt
  }
  const context = buildBrandContextText(brand)
  return context ? `${context}\n\n${prompt}` : prompt
}
