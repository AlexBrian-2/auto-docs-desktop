const PATTERNS: Array<[RegExp, string]> = [
  [/(?:api[_-]?key|secret|token|password)\s*[:=]\s*['"]?[A-Za-z0-9_\-]{16,}['"]?/gi, '[REDACTED_SECRET]'],
  [/sk-[A-Za-z0-9]{20,}/g, '[REDACTED_OPENAI_KEY]'],
  [/ghp_[A-Za-z0-9]{30,}/g, '[REDACTED_GH_TOKEN]'],
  [/AKIA[0-9A-Z]{16}/g, '[REDACTED_AWS_KEY]'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]'],
  [/https?:\/\/[^\s'"]*(?:internal|corp|local)[^\s'"]*/gi, '[REDACTED_INTERNAL_URL]']
]

export function scrub(text: string): string {
  let out = text
  for (const [re, rep] of PATTERNS) out = out.replace(re, rep)
  return out
}

export function looksLikeSecret(text: string): boolean {
  return PATTERNS.some(([re]) => re.test(text))
}