import { useState } from 'react'
import { useStore } from '../store'
import { useLookups } from '../lookups'
import { AGENTS } from '../agents'
import { draft, type DraftRequest, type Mode } from '../ai/claude'
import { Badge, Button, Card, STATUS_TONE, Segmented, Select, money } from '../components/ui'
import type { QueueItem } from '../types'

export default function Queue() {
  const { state, dispatch } = useStore()
  const [agent, setAgent] = useState('all')
  const [show, setShow] = useState<'open' | 'approved' | 'dismissed'>('open')
  const items = state.queue.filter((q) => q.status === show && (agent === 'all' || q.agent === agent))
  const total = items.reduce((n, q) => n + q.impact, 0)
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-[34px] tracking-tight text-label">Work queue</h1>
          <p className="text-[15px] text-label-2">Every item is a proposed action with its reasoning. Nothing runs until you approve it.</p>
        </div>
        <div className="text-right text-[15px] text-label-2">{items.length} items · {money(total)} at stake</div>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={show} options={['open', 'approved', 'dismissed'] as const} onChange={setShow} />
        <Select value={agent} onChange={setAgent}>
          <option value="all">All agents</option>
          {AGENTS.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
        </Select>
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
  const req = requestFor(q, L)
  const onDraft = async () => {
    if (!req) return
    setBusy(true)
    const r = await draft(req, (t) => dispatch({ type: 'queue/draft', id: q.id, draft: t }))
    dispatch({ type: 'queue/draft', id: q.id, draft: r.text })
    setMode(r.mode); setBusy(false)
  }
  return (
    <article className="rounded-md border border-separator bg-cell p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[q.severity]}>{q.severity}</Badge>
            <span className="text-[13px] text-label-2">{q.agent}</span>
            <span className="text-[13px] text-label-3">· est. {money(q.impact)}</span>
          </div>
          <h3 className="mt-1 font-medium text-label">{q.title}</h3>
          <p className="mt-1 text-[15px] text-label-2"><span className="font-medium text-label">Why:</span> {q.rationale}</p>
          <p className="mt-1 text-[15px] text-label-2"><span className="font-medium text-label">Proposed:</span> {q.action}</p>
        </div>
        {q.status === 'open' && (
          <div className="flex shrink-0 flex-col gap-2">
            <Button kind="tinted" onClick={onApprove}>Approve</Button>
            {req && <Button kind="plain" onClick={onDraft} disabled={busy}>{busy ? 'Drafting…' : q.draft ? 'Redraft' : 'Draft with AI'}</Button>}
            <Button kind="destructive" onClick={onDismiss}>Dismiss</Button>
          </div>
        )}
      </div>
      {q.draft && (
        <div className="mt-3 rounded-sm bg-fill p-3">
          <div className="mb-1 flex items-center justify-between text-[13px] text-label-2">
            <span>Draft {mode === 'claude' ? '· written by Claude' : mode === 'template' ? '· template (Claude unavailable here)' : ''}</span>
            <button className="hover:underline" onClick={() => navigator.clipboard?.writeText(q.draft!).catch(() => {})}>Copy</button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-[15px] text-label">{q.draft}</pre>
        </div>
      )}
    </article>
  )
}

function requestFor(q: QueueItem, L: ReturnType<typeof useLookups>): DraftRequest | null {
  const claim = L.claim.get(q.refs.find((r) => r.kind === 'claim')?.id ?? '')
  const patient = L.patient.get(q.refs.find((r) => r.kind === 'patient')?.id ?? '')
  if (q.agent === 'Denial Resolver' && claim && patient && !q.action.startsWith('Write off'))
    return { kind: 'appeal', context: { claimId: claim.id, payer: claim.payer, memberId: patient.memberId, patient: patient.name, dos: claim.dos, cpt: claim.cpt, amount: claim.amount, provider: L.provider.get(claim.providerId)?.name ?? '', denialCode: claim.denialCode ?? '', denialReason: claim.denialReason ?? '', argument: q.rationale } }
  if (patient && ['Eligibility Sentinel', 'No-show Guard', 'Waitlist Backfill'].includes(q.agent))
    return { kind: 'patient-message', context: { firstName: patient.name.split(' ')[0], ask: q.action, context: q.title } }
  return { kind: 'summary', context: { situation: q.rationale, action: q.action } }
}
