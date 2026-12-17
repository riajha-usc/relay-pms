import Anthropic from '@anthropic-ai/sdk'

/**
 * Vercel serverless endpoint for AI drafts. The browser never sees the key:
 * set ANTHROPIC_API_KEY in the Vercel project's environment variables.
 * Prompts carry only the fields a document needs (see src/ai/claude.ts).
 */
export async function POST(request: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: 'not_configured' }, { status: 503 })
  let prompt = ''
  try {
    const body = (await request.json()) as { prompt?: unknown }
    if (typeof body.prompt !== 'string' || body.prompt.length > 6000) return Response.json({ error: 'bad_request' }, { status: 400 })
    prompt = body.prompt
  } catch {
    return Response.json({ error: 'bad_request' }, { status: 400 })
  }
  const client = new Anthropic()
  try {
    const res = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 1024,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: prompt }],
    })
    if (res.stop_reason === 'refusal') return Response.json({ error: 'refused' }, { status: 422 })
    const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim()
    return Response.json({ text, model: res.model })
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return Response.json({ error: 'rate_limited' }, { status: 429 })
    if (err instanceof Anthropic.APIError) return Response.json({ error: 'upstream', status: err.status }, { status: 502 })
    return Response.json({ error: 'unknown' }, { status: 500 })
  }
}
