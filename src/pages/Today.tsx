import { useStore } from '../store'
import { useLookups, fmtTime } from '../lookups'
import { Avatar, Card, Dot, STATUS_TONE, Stat, money } from '../components/ui'
import { Icon } from '../components/icons'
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
  const todayJobs = state.printJobs.filter((j) => L.appointment.get(j.appointmentId)?.date === state.today)
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const dateLabel = new Date(state.today + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="hero relative overflow-hidden rounded-lg p-6 text-white">
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full opacity-30" style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }} />
        <div className="text-[13px] font-medium uppercase tracking-wider text-white/60">{dateLabel}</div>
        <h1 className="mt-1 text-[28px] font-bold leading-9 tracking-tight">{greeting}. Here is what needs you.</h1>
        <p className="mt-1 max-w-2xl text-[15px] text-white/70">Nine agents ran {state.queue.length} checks across both locations and {todayJobs.length} chairside prints. {open.length} need a decision.</p>
        <div className="mt-5 flex flex-wrap items-center gap-6">
          {[[`${live.length}`, 'visits today'], [`${todayJobs.length}`, 'prints today'], [money(atRisk), 'protected if you approve the queue']].map(([v, l]) => (
            <div key={l}><div className="text-[24px] font-bold leading-7 tabular-nums">{v}</div><div className="text-[12px] text-white/60">{l}</div></div>
          ))}
          <a href="#queue" className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-sm bg-accent-fill px-4 text-[15px] font-semibold text-white hover:brightness-110">Open the queue <Icon name="queue" size={16} /></a>
        </div>
      </header>
      <Tour />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Checked in" value={live.filter((a) => a.status === 'checked-in').length} hint={`of ${live.length} visits today`} tone="info" icon={<Icon name="patients" size={18} />} />
        <Stat label="Coverage issues" value={issues} hint="before today's visits" tone={issues ? 'bad' : 'good'} icon={<Icon name="check" size={18} />} />
        <Stat label="Prints today" value={todayJobs.length} hint={`${todayJobs.filter((j) => j.status === 'queued').length} still queued`} tone="warm" icon={<Icon name="production" size={18} />} />
        <Stat label="Denied, unworked" value={money(denied)} hint={`${deniedClaims.length} claims`} tone={denied ? 'bad' : 'good'} icon={<Icon name="revenue" size={18} />} />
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
        <Card title="Today’s schedule" className="lg:col-span-3" right={<a href="#schedule" className="text-[13px] text-accent-text hover:underline">Open schedule</a>}>
          <div className="-mx-4 -my-4 max-h-[32rem] overflow-y-auto">
            <table className="w-full text-[15px]">
              <thead className="sticky top-0 bg-cell text-left text-[13px] text-label-3">
                <tr className="border-b border-separator">
                  <th className="px-4 py-2">Time</th><th className="py-2 pr-3">Patient</th><th className="py-2 pr-3">Provider</th><th className="py-2 pr-3">Coverage</th><th className="py-2 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-separator">
                {todays.map((a) => {
                  const p = L.patient.get(a.patientId)
                  return (
                    <tr key={a.id} className={a.status === 'cancelled' ? 'opacity-50' : undefined}>
                      <td className="whitespace-nowrap px-4 py-2 tabular-nums text-label-2">{fmtTime(a.time)}</td>
                      <td className="py-2 pr-3 text-label"><span className="flex items-center gap-2"><Avatar name={p?.name ?? '?'} size={24} />{p?.name}</span></td>
                      <td className="py-2 pr-3 text-label-2">{L.provider.get(a.providerId)?.name}</td>
                      <td className="py-2 pr-3"><Dot tone={STATUS_TONE[a.eligibility]}>{a.eligibility}</Dot></td>
                      <td className="py-2 pr-4"><Dot tone={STATUS_TONE[a.status]}>{a.status}</Dot></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <Card title="Activity">
        <ul className="space-y-1.5 text-[15px]">
          {state.log.slice(0, 8).map((e) => (
            <li key={e.id} className="flex gap-2 text-label-2">
              <span className={e.actor === 'agent' ? 'text-accent' : 'text-label-3'}>{e.actor === 'agent' ? '◆' : '●'}</span>{e.text}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
