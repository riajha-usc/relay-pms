import { useState } from 'react'
import { useStore } from '../store'
import { useLookups } from '../lookups'
import { AGENTS } from '../agents'
import { draft, type DraftRequest, type Mode } from '../ai/claude'
import { Button, Card, Segmented, Select, cx, hue, money } from '../components/ui'
import { Icon } from '../components/icons'
import type { QueueItem } from '../types'

const SEV: Record<string, string> = { high: 'var(--red-dot)', medium: 'var(--orange-dot)', low: 'var(--gray-dot)' }

export default function Queue() {
  const { state, dispatch } = useStore()
  const [agent, setAgent] = useState('all')
  const [show, setShow] = useState<'open' | 'approved' | 'dismissed'>('open')
  const items = state.queue.filter((q) => q.status === show && (agent === 'all' || q.agent === agent))
  const total = items.reduce((n, q) => n + q.impact, 0)
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Work Queue</h1>
        <p className="mt-1 text-[15px] text-label-2">Each item is a proposed action with its reasoning. Nothing runs until you approve it.</p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={show} options={['open', 'approved', 'dismissed'] as const} onChange={setShow} />
        <Select value={agent} onChange={setAgent}>
          <option value="all">All agents</option>
          {AGENTS.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
        </Select>
        <span className="ml-auto text-[13px] text-label-2">{items.length} items, {money(total)} at stake</span>
      </div>
      <div className="space-y-3">
        {items.map((q) => <Item key={q.id} q={q} onApprove={() => dispatch({ type: 'queue/approve', id: q.id })} onDismiss={() => dispatch({ type: 'queue/dismiss', id: q.id })} />)}
        {items.length === 0 && <Card><p className="text-[15px] text-label-2">Nothing here.</p></Card>}
      </div>
    </div>
  )
}

function Item({ q, onApprove, onDismiss }: { q: QueueItem; onApprove: () => void; onDismiss: () => void }) {
  const { dispatch } = useStore()
  const L = useLookups()
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<Mode | null>(null)
  const [copied, setCopied] = useState(false)
  const req = requestFor(q, L)
  const onDraft = async () => {
    if (!req) return
    setBusy(true)
    const r = await draft(req, (t) => dispatch({ type: 'queue/draft', id: q.id, draft: t }))
    dispatch({ type: 'queue/draft', id: q.id, draft: r.text })
    setMode(r.mode); setBusy(false)
  }
  const onCopy = () => navigator.clipboard?.writeText(q.draft ?? '').then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }).catch(() => {})
  return (
    <article className={cx('flex overflow-hidden rounded-md border border-separator bg-cell', q.status !== 'open' && 'opacity-70')}>
      <span className="w-1 shrink-0" style={{ background: SEV[q.severity] }} />
      <div className="min-w-0 flex-1 p-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-[15px] font-semibold leading-5 text-label">{q.title}</h3>
          <span className="shrink-0 text-[13px] tabular-nums text-label-2">{money(q.impact)}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-label-3"><span className="h-2 w-2 rounded-sm" style={{ background: hue(q.agent) }} />{q.agent} · {q.severity} priority</div>
        <dl className="mt-3 grid gap-x-3 gap-y-1 text-[15px] leading-5 sm:grid-cols-[auto_1fr]">
          <dt className="text-label-3">Why</dt><dd className="text-label-2">{q.rationale}</dd>
          <dt className="text-label-3">Action</dt><dd className="text-label">{q.action}</dd>
        </dl>
        {q.draft && (
          <div className="mt-3 rounded-sm bg-fill p-3">
            <div className="mb-1.5 flex items-center justify-between text-[12px] text-label-3">
              <span>{mode === 'claude' ? 'Drafted by Claude' : mode === 'template' ? 'Template draft (Claude unavailable here)' : 'Draft'}</span>
              <button className="inline-flex min-h-7 items-center gap-1 text-accent-text" onClick={onCopy}><Icon name="copy" size={13} />{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-[14px] leading-5 text-label">{q.draft}</pre>
          </div>
        )}
        {q.status === 'open' && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button kind="tinted" onClick={onApprove}><Icon name="check" size={14} />Approve</Button>
            {req && <Button kind="plain" onClick={onDraft} disabled={busy}><Icon name="sparkle" size={14} />{busy ? 'Drafting' : q.draft ? 'Redraft' : 'Draft with AI'}</Button>}
            <span className="flex-1" />
            <Button kind="destructive" onClick={onDismiss}>Dismiss</Button>
          </div>
        )}
      </div>
    </article>
  )
}

function requestFor(q: QueueItem, L: ReturnType<typeof useLookups>): DraftRequest | null {
  const claim = L.claim.get(q.refs.find((r) => r.kind === 'claim')?.id ?? '')
  const patient = L.patient.get(q.refs.find((r) => r.kind === 'patient')?.id ?? '')
  if (q.agent === 'Denial Resolver' && claim && patient && !q.action.startsWith('Write off'))
    return { kind: 'appeal', context: { claimId: claim.id, payer: claim.payer, memberId: patient.memberId, patient: patient.name, dos: claim.dos, cdt: claim.cdt, amount: claim.amount, provider: L.provider.get(claim.providerId)?.name ?? '', denialCode: claim.denialCode ?? '', denialReason: claim.denialReason ?? '', argument: q.rationale } }
  if (patient && ['Eligibility Sentinel', 'No-show Guard', 'Waitlist Backfill'].includes(q.agent))
    return { kind: 'patient-message', context: { firstName: patient.name.split(' ')[0], ask: q.action, context: q.title } }
  return { kind: 'summary', context: { situation: q.rationale, action: q.action } }
}
