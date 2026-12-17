import { useStore } from '../store'
import { useLookups } from '../lookups'
import { daysBetween } from '../data/random'
import { Badge, Button, Card, STATUS_TONE, Stat, money } from '../components/ui'
import { Icon } from '../components/icons'
import type { ClaimStatus } from '../types'

const STAGES: ClaimStatus[] = ['draft', 'scrubbed', 'submitted', 'denied', 'appealed', 'paid']
const NEXT: Partial<Record<ClaimStatus, [ClaimStatus, string]>> = { draft: ['scrubbed', 'Scrub'], scrubbed: ['submitted', 'Submit'], submitted: ['paid', 'Post payment'] }

export default function Revenue() {
  const { state, dispatch } = useStore()
  const L = useLookups()
  const c = state.claims
  const outstanding = c.filter((x) => ['submitted', 'denied', 'appealed'].includes(x.status))
  const ar = outstanding.reduce((n, x) => n + x.amount, 0)
  const daysAR = outstanding.length ? Math.round(outstanding.reduce((n, x) => n + daysBetween(x.dos, state.today), 0) / outstanding.length) : 0
  const adjudicated = c.filter((x) => !['draft', 'scrubbed'].includes(x.status)).length
  const denialRate = adjudicated ? Math.round((c.filter((x) => x.status === 'denied' || x.status === 'appealed').length / adjudicated) * 100) : 0
  const collected = c.reduce((n, x) => n + x.paid, 0)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Revenue cycle</h1>
        <p className="text-[15px] text-label-2">Claims move left to right. Denials are worked by expected recovery, not arrival order.</p>
      </header>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Outstanding A/R" value={money(ar)} hint={`${outstanding.length} claims`} tone="info" icon={<Icon name="revenue" size={18} />} />
        <Stat label="Days in A/R" value={daysAR} hint="target < 35" tone={daysAR > 35 ? 'bad' : 'good'} icon={<Icon name="schedule" size={18} />} />
        <Stat label="Denial rate" value={`${denialRate}%`} hint="industry 10–15%" tone={denialRate > 10 ? 'bad' : 'good'} icon={<Icon name="x" size={18} />} />
        <Stat label="Collected (30d)" value={money(collected)} tone="good" icon={<Icon name="check" size={18} />} />
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(6, minmax(11rem, 1fr))' }}>
        {STAGES.map((s) => {
          const items = c.filter((x) => x.status === s).sort((a, b) => b.amount - a.amount)
          return (
            <div key={s} className="rounded-md bg-fill/60">
              <div className="flex items-center justify-between px-3 py-2">
                <Badge tone={STATUS_TONE[s]}>{s}</Badge>
                <span className="text-[13px] text-label-2">{items.length} · {money(items.reduce((n, x) => n + x.amount, 0))}</span>
              </div>
              <ul className="max-h-[26rem] space-y-2 overflow-y-auto px-2 pb-2">
                {items.slice(0, 25).map((x) => (
                  <li key={x.id} className="rounded-sm border border-separator bg-cell p-2 text-[13px]">
                    <div className="flex justify-between font-medium text-label"><span>{L.patient.get(x.patientId)?.name}</span><span>{money(x.amount)}</span></div>
                    <div className="text-label-2">{x.payer} · {x.cdt} · {x.dos}</div>
                    {x.denialCode && <div className="mt-1 text-[var(--red-text)]">{x.denialCode} {x.denialReason}</div>}
                    {NEXT[s] && <div className="mt-1.5"><Button small kind="tinted" onClick={() => dispatch({ type: 'claim/status', id: x.id, status: NEXT[s]![0] })}>{NEXT[s]![1]}</Button></div>}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      <Card title="Denials by reason">
        <table className="w-full text-[15px]">
          <thead className="text-left text-[13px] text-label-3"><tr className="border-b border-separator"><th className="py-1">Code</th><th>Reason</th><th>Count</th><th>Amount</th><th>Preventable upstream?</th></tr></thead>
          <tbody>
            {Object.entries(c.filter((x) => x.denialCode).reduce<Record<string, { reason: string; n: number; amt: number }>>((m, x) => {
              const k = x.denialCode!; m[k] = m[k] ?? { reason: x.denialReason!, n: 0, amt: 0 }; m[k].n++; m[k].amt += x.amount; return m
            }, {})).sort((a, b) => b[1].amt - a[1].amt).map(([code, v]) => (
              <tr key={code} className="border-t border-separator">
                <td className="py-1.5 font-mono text-[13px]">{code}</td><td>{v.reason}</td><td>{v.n}</td><td>{money(v.amt)}</td>
                <td>{['CO-197', 'PR-27', 'CO-16'].includes(code) ? <Badge tone="teal">yes · eligibility/auth</Badge> : <Badge>coding</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
