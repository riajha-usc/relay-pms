/**
 * AI adapter. Drafts come from Claude through a server-side endpoint (/api/draft)
 * or, inside a Claude-hosted preview, the host's own capability. Anywhere else a
 * deterministic template produces the same shape, so the product never blocks
 * on the model. Nothing here is auto-sent: every draft lands in the queue for a
 * human to approve.
 */
type Sample = ((input: string, opts?: { modelTier?: string; onText?: (p: { text: string }) => void }) => Promise<{ text: string }>) & {
  limits?: () => Promise<unknown>
}
type ClaudeWindow = Window & { claude?: { use?: (name: string) => Promise<Sample | null> } }

let samplePromise: Promise<Sample | null> | null = null

export function getSample(): Promise<Sample | null> {
  if (!samplePromise) {
    const w = window as ClaudeWindow
    samplePromise = w.claude?.use ? w.claude.use('sample').catch(() => null) : Promise.resolve(null)
  }
  return samplePromise
}

export type Mode = 'claude' | 'template'

export interface DraftRequest {
  kind: 'appeal' | 'patient-message' | 'summary'
  context: Record<string, string | number>
}

const SYSTEM = `You write short, specific operational documents for a US dental practice. Plain language, no placeholders, no markdown headers. Use only the facts given. Output the document only.`

function prompt(r: DraftRequest): string {
  const facts = Object.entries(r.context).map(([k, v]) => `${k}: ${v}`).join('\n')
  const task = {
    appeal: 'Write a claim appeal letter to the payer (under 180 words). Cite the denial code, state why the service was medically necessary and properly billed, and request reprocessing.',
    'patient-message': 'Write a friendly SMS (under 320 characters) to the patient asking for the action described. Include the practice name and a way to reply.',
    summary: 'Write a two-sentence briefing for the practice manager on the situation and the recommended action.',
  }[r.kind]
  return `${SYSTEM}\n\n${task}\n\nFacts:\n${facts}`
}

function template(r: DraftRequest): string {
  const c = r.context
  if (r.kind === 'appeal')
    return `To: ${c.payer} Appeals Department\nRe: Claim ${c.claimId}, member ${c.memberId}, date of service ${c.dos}\n\nWe are appealing the denial of CDT ${c.cdt} (${c.denialCode}: ${c.denialReason}). The service rendered by ${c.provider} was medically necessary and documented in the visit note dated ${c.dos}. ${c.argument}\n\nWe request that the claim be reprocessed for payment of the billed amount of $${c.amount}. Supporting documentation is attached.\n\nHarbor Dental Group, Billing Office`
  if (r.kind === 'patient-message')
    return `Hi ${c.firstName}, this is Harbor Dental. ${c.ask} Reply YES to confirm or call (510) 555-0100. Thank you!`
  return `${c.situation} Recommended: ${c.action}.`
}

/** On a Vercel deployment, /api/draft holds the key server-side. Anywhere without it, this returns null fast. */
async function viaEndpoint(p: string): Promise<string | null> {
  try {
    const res = await fetch('/api/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: p }), signal: AbortSignal.timeout(25000) })
    if (!res.ok) return null
    const data = (await res.json()) as { text?: string }
    return typeof data.text === 'string' && data.text.trim() ? data.text.trim() : null
  } catch {
    return null
  }
}

export async function draft(r: DraftRequest, onText?: (t: string) => void): Promise<{ text: string; mode: Mode }> {
  const p = prompt(r)
  const sample = await getSample()
  if (sample) {
    try {
      const res = await sample(p, { modelTier: 'quick', onText: (x) => onText?.(x.text) })
      return { text: res.text.trim(), mode: 'claude' }
    } catch { /* fall through to the endpoint, then the template */ }
  }
  const remote = await viaEndpoint(p)
  if (remote) return { text: remote, mode: 'claude' }
  return { text: template(r), mode: 'template' }
}
