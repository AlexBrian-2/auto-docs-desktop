export interface LLMSettings { apiKey?: string; baseUrl?: string; model?: string; temperature?: number }

export async function chat(settings: LLMSettings, messages: { role: string; content: string }[], opts: { json?: boolean } = {}): Promise<string> {
  const base = (settings.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')
  const url = base + '/chat/completions'
  const headers: any = { 'Content-Type': 'application/json' }
  if (settings.apiKey) headers['Authorization'] = `Bearer ${settings.apiKey}`
  const body: any = {
    model: settings.model || 'gpt-4o-mini',
    messages,
    temperature: settings.temperature ?? 0.3
  }
  if (opts.json) body.response_format = { type: 'json_object' }
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`LLM error ${res.status}: ${await res.text()}`)
  const data: any = await res.json()
  return data.choices?.[0]?.message?.content ?? ''
}