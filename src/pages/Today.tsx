import { useStore } from '../store'
import { useLookups, fmtTime } from '../lookups'
import { Card, Dot, STATUS_TONE, Stat, money } from '../components/ui'
import Tour from '../components/Tour'

const SEV: Record<string, string> = { high: 'var(--red-dot)', medium: 'var(--orange-dot)', low: 'var(--gray-dot)' }

export default function Today() {
  const { state } = useStore()
  const L = useLookups()
  const todays = state.appointments.filter((a) => a.date === state.today).sort((a, b) => a.time.localeCompare(b.time))
  const live = todays.filter((a) => a.status !== 'cancelled')
  const issues = live.filter((a) => a.eligibility !== 'verified').length
  const open = state.queue.filter((q) => q.status === 'open')
  const atRisk = open.reduce((n, q) => n + q.impact, 0)
  const deniedClaims = state.claims.filter((c) => c.status === 'denied')
  const denied = deniedClaims.reduce((n, c) => n + c.amount, 0)
  const prints = state.printJobs.filter((j) => state.appointments.find((a) => a.id === j.appointmentId)?.date === state.today).length
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">{greeting}. Here is what needs you.</h1>
        <p className="mt-1 text-[15px] text-label-2">{state.queue.length} checks ran across both locations and {prints} chairside prints. {open.length} need a decision.</p>
      </header>
      <Tour />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Visits today" value={live.length} hint={`${live.filter((a) => a.status === 'checked-in').length} checked in`} />
        <Stat label="Coverage issues" value={issues} hint="before today's visits" tone={issues ? 'bad' : 'good'} />
        <Stat label="Protected if approved" value={money(atRisk)} hint={`${open.length} open items`} tone="good" />
        <Stat label="Denied, unworked" value={money(denied)} hint={`${deniedClaims.length} claims`} tone={denied ? 'bad' : 'good'} />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Top of the queue" className="lg:col-span-2" right={<a href="#queue" className="text-[13px] text-accent-text hover:underline">See all {open.length}</a>}>
          <ul className="-mx-4 -my-4 divide-y divide-separator">
            {open.slice(0, 7).map((q) => (
              <li key={q.id} className="flex items-start gap-3 px-4 py-3">
                <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full" style={{ background: SEV[q.severity] }} />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] leading-5 text-label">{q.title}</div>
                  <div className="mt-0.5 text-[13px] text-label-3">{q.agent}</div>
                </div>
                <div className="shrink-0 text-[13px] tabular-nums text-label-2">{money(q.impact)}</div>
              </li>
            ))}
            {open.length === 0 && <li className="px-4 py-3 text-[15px] text-label-2">Queue is clear.</li>}
          </ul>
        </Card>
        <Card title="Today’s schedule" className="lg:col-span-3" right={<span className="text-[13px] text-label-3">{todays.length} visits · 2 locations</span>}>
          <div className="-mx-4 -my-4 max-h-[32rem] overflow-y-auto">
            <table className="w-full text-[15px]">
              <thead className="sticky top-0 bg-cell text-left text-[13px] text-label-3">
                <tr className="border-b border-separator">
                  <th className="px-4 py-2">Time</th><th className="py-2 pr-3">Patient</th><th className="py-2 pr-3">Provider</th><th className="py-2 pr-3">Coverage</th><th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-separator">
                {todays.map((a) => (
                  <tr key={a.id} className={a.status === 'cancelled' ? 'opacity-50' : undefined}>
                    <td className="whitespace-nowrap px-4 py-2 tabular-nums text-label-2">{fmtTime(a.time)}</td>
                    <td className="py-2 pr-3 text-label">{L.patient.get(a.patientId)?.name}</td>
                    <td className="py-2 pr-3 text-label-2">{L.provider.get(a.providerId)?.name}</td>
                    <td className="py-2 pr-3"><Dot tone={STATUS_TONE[a.eligibility]}>{a.eligibility}</Dot></td>
                    <td className="py-2 pr-4"><Dot tone={STATUS_TONE[a.status]}>{a.status}</Dot></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <Card title="Activity">
        <ul className="space-y-1.5 text-[15px]">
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
