import { useState } from 'react'
import { useStore } from '../store'
import { useLookups } from '../lookups'
import { AGENTS } from '../agents'
import { draft, type DraftRequest, type Mode } from '../ai/claude'
import { Badge, Button, Card, STATUS_TONE, cx, money } from '../components/ui'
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
          <h1 className="text-2xl font-semibold text-slate-900">Work queue</h1>
          <p className="text-sm text-slate-500">Every item is a proposed action with its reasoning. Nothing runs until you approve it.</p>
        </div>
        <div className="text-right text-sm text-slate-600">{items.length} items · {money(total)} at stake</div>
      </header>
      <div className="flex flex-wrap gap-2">
        {(['open', 'approved', 'dismissed'] as const).map((s) => (
          <button key={s} onClick={() => setShow(s)} className={cx('rounded-full px-3 py-1 text-xs font-medium', show === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200')}>{s}</button>
        ))}
        <span className="mx-2 border-l border-slate-200" />
        {['all', ...AGENTS.map((a) => a.name)].map((a) => (
          <button key={a} onClick={() => setAgent(a)} className={cx('rounded-full px-3 py-1 text-xs font-medium', agent === a ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200')}>{a}</button>
        ))}
      </div>
      <div className="space-y-3">
        {items.map((q) => <Item key={q.id} q={q} onApprove={() => dispatch({ type: 'queue/approve', id: q.id })} onDismiss={() => dispatch({ type: 'queue/dismiss', id: q.id })} />)}
        {items.length === 0 && <Card><p className="text-sm text-slate-500">Nothing here.</p></Card>}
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
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[q.severity]}>{q.severity}</Badge>
            <span className="text-xs text-slate-500">{q.agent}</span>
            <span className="text-xs text-slate-400">· est. {money(q.impact)}</span>
          </div>
          <h3 className="mt-1 font-medium text-slate-900">{q.title}</h3>
          <p className="mt-1 text-sm text-slate-600"><span className="font-medium text-slate-700">Why:</span> {q.rationale}</p>
          <p className="mt-1 text-sm text-slate-600"><span className="font-medium text-slate-700">Proposed:</span> {q.action}</p>
        </div>
        {q.status === 'open' && (
          <div className="flex shrink-0 flex-col gap-2">
            <Button onClick={onApprove}>Approve</Button>
            {req && <Button kind="ghost" onClick={onDraft} disabled={busy}>{busy ? 'Drafting…' : q.draft ? 'Redraft' : 'Draft with AI'}</Button>}
            <Button kind="danger" onClick={onDismiss}>Dismiss</Button>
          </div>
        )}
      </div>
      {q.draft && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span>Draft {mode === 'claude' ? '· written by Claude' : mode === 'template' ? '· template (Claude unavailable here)' : ''}</span>
            <button className="hover:underline" onClick={() => navigator.clipboard?.writeText(q.draft!).catch(() => {})}>Copy</button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700">{q.draft}</pre>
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
