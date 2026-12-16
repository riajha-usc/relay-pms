import { useStore } from '../store'
import { useLookups, fmtTime } from '../lookups'
import { Badge, Card, STATUS_TONE, Stat, money } from '../components/ui'

export default function Today() {
  const { state } = useStore()
  const L = useLookups()
  const todays = state.appointments.filter((a) => a.date === state.today).sort((a, b) => a.time.localeCompare(b.time))
  const live = todays.filter((a) => a.status !== 'cancelled')
  const issues = live.filter((a) => a.eligibility !== 'verified').length
  const open = state.queue.filter((q) => q.status === 'open')
  const atRisk = open.reduce((n, q) => n + q.impact, 0)
  const denied = state.claims.filter((c) => c.status === 'denied').reduce((n, c) => n + c.amount, 0)

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-[28px] font-bold leading-[34px] tracking-tight text-label">Good morning. Here is what needs you.</h1>
        <p className="text-[15px] text-label-2">Relay ran {state.queue.length} checks overnight across both locations. {open.length} need a decision.</p>
      </header>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Visits today" value={live.length} hint={`${live.filter((a) => a.status === 'checked-in').length} checked in`} />
        <Stat label="Coverage issues today" value={issues} hint="unverified, inactive or needs auth" tone={issues ? 'bad' : 'good'} />
        <Stat label="Dollars protected if approved" value={money(atRisk)} hint={`${open.length} open queue items`} tone="good" />
        <Stat label="Denied, unworked" value={money(denied)} hint={`${state.claims.filter((c) => c.status === 'denied').length} claims`} tone={denied ? 'bad' : 'good'} />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Top of the queue" className="lg:col-span-2" right={<a href="#queue" className="text-[13px] text-accent-text hover:underline">Open queue →</a>}>
          <ul className="space-y-3">
            {open.slice(0, 6).map((q) => (
              <li key={q.id} className="flex gap-3">
                <Badge tone={STATUS_TONE[q.severity]}>{q.severity}</Badge>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-medium text-label">{q.title}</div>
                  <div className="text-[13px] text-label-2">{q.agent} · {money(q.impact)}</div>
                </div>
              </li>
            ))}
            {open.length === 0 && <li className="text-[15px] text-label-2">Queue is clear. Nice.</li>}
          </ul>
        </Card>
        <Card title="Today’s schedule" className="lg:col-span-3" right={<span className="text-[13px] text-label-2">{state.locations.length} locations</span>}>
          <div className="max-h-[32rem] overflow-y-auto">
            <table className="w-full text-[15px]">
              <thead className="sticky top-0 bg-cell text-left text-[13px] font-medium text-label-2">
                <tr><th className="py-1 pr-3">Time</th><th className="pr-3">Patient</th><th className="pr-3">Provider</th><th className="pr-3">Coverage</th><th>Status</th></tr>
              </thead>
              <tbody>
                {todays.map((a) => (
                  <tr key={a.id} className="border-t border-separator">
                    <td className="py-1.5 pr-3 tabular-nums text-label-2">{fmtTime(a.time)}</td>
                    <td className="pr-3 font-medium text-label">{L.patient.get(a.patientId)?.name}</td>
                    <td className="pr-3 text-label-2">{L.provider.get(a.providerId)?.name}</td>
                    <td className="pr-3"><Badge tone={STATUS_TONE[a.eligibility]}>{a.eligibility}</Badge></td>
                    <td><Badge tone={STATUS_TONE[a.status]}>{a.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <Card title="Activity">
        <ul className="space-y-1 text-[15px]">
          {state.log.slice(0, 8).map((e) => (
            <li key={e.id} className="flex gap-2 text-label-2">
              <span className={e.actor === 'agent' ? 'text-accent-text' : 'text-label-3'}>{e.actor === 'agent' ? '◆' : '●'}</span>{e.text}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
