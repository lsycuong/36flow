const AI_FAILURE_PATTERN = /api\s*error\s*(?::\s*)?\d{3}|no active credentials|invalid_request_error|model_not_found|provider_response|insufficient_credits|insufficient credit|quota is not enough|quota exceeded|rate limit exceeded|claude code process exited/i

function extractPostEnvelope(raw: string): { title?: string, description: string } | null {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) {
    return null
  }
  try {
    const parsed = JSON.parse(match[0])
    const description = parsed?.description || parsed?.desc || parsed?.content || parsed?.caption
    if (typeof description !== 'string' || description.trim().length === 0) {
      return null
    }
    return {
      title: typeof parsed?.title === 'string' ? parsed.title : undefined,
      description,
    }
  }
  catch {
    return null
  }
}

export function looksLikeAiFailureContent(text: string): boolean {
  const trimmed = (text || '').trim()
  if (!trimmed) {
    return true
  }
  const looksLikeUpstreamError = AI_FAILURE_PATTERN.test(trimmed) && (
    trimmed.length < 120 || /^(?:\{|error:|api error:|invalid_|failure:)/i.test(trimmed)
  )
  if (looksLikeUpstreamError) {
    return true
  }
  if (/^\{\s*"/.test(trimmed) && /"(?:description|imagePrompts|title)"\s*:/.test(trimmed)) {
    return true
  }
  return trimmed.length < 8
}

export function cleanSocialPostText(raw: string): string {
  if (!raw) {
    return ''
  }

  let text = raw.trim()
  const envelope = extractPostEnvelope(text)
  if (envelope) {
    text = envelope.description.trim()
  }

  text = text
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/🔍\s*\*\*Skill Analysis\*\*[\s\S]*?(?=\n\n[^\n]|🔧|📋|$)/gi, '')
    .replace(/🔧\s*\*\*Loading Skills\*\*[\s\S]*?(?=\n\n[^\n]|📋|$)/gi, '')
    .replace(/📋\s*\*\*Execution Plan\*\*[\s\S]*?(?=\n\n[^\n#*-]|$)/gi, '')
    .replace(/^.*Required:\s*`?[\w-].*$/gim, '')
    .replace(/^.*Reason:.*$/gim, '')
    // eslint-disable-next-line regexp/no-super-linear-backtracking
    .replace(/(?:\n|^)[ \t]*(?:(?:-{3,}|\*{3,})[ \t]*)?#{0,6}[ \t]*(?:(?:🎨|📸|🖼️)[ \t]*)?(?:\d+[ \t]+)?(?:slide[ \t]+)?(?:visual|image)[ \t]*prompt[\s\S]*$/gi, '')
    .replace(/(?:\n|^)\s*(?:(?:-{3,}|\*{3,})\s*)?\*{1,2}(?:visual|image)\s*prompt[\s\S]*$/gi, '')
    .replace(/(?:\n|^)\s*(?:(?:-{3,}|\*{3,})\s*)?\*{0,2}Slide\s*\d+\s*\([^)]+\):[\s\S]*$/gi, '')
    .replace(/(?:\n|^)\s*(?:Gợi ý hình ảnh|Prompt tạo ảnh|Image prompt)[\s\S]*$/gi, '')
    .replace(/^```[a-z]*\n?/gim, '')
    .replace(/```$/gm, '')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/__([^_\n]+)__/g, '$1')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/gm, '$1$2')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/^[ \t]*>[ \t]?/gm, '')
    .replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, '')
    .replace(/\[([^\]\n]+)\]\((?:https?:)?\/\/[^)\s]+\)/g, '$1')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '• ')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return text
}

export function isInvalidAgentContent(text: string): boolean {
  const trimmed = (text || '').trim()
  if (trimmed.length < 20) {
    return true
  }
  const looksLikeUpstreamError = AI_FAILURE_PATTERN.test(trimmed) && (
    trimmed.length < 120 || /^(?:\{|error:|api error:|invalid_|failure:)/i.test(trimmed)
  )
  if (looksLikeUpstreamError) {
    return true
  }
  if (/"imagePrompts"\s*:/.test(trimmed) || /^\{\s*"/.test(trimmed)) {
    return true
  }
  return trimmed === 'Nội dung bài viết'
}
