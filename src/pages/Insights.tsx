import { useStore } from '../store'
import { Card, money } from '../components/ui'
import { addDays } from '../data/random'

function Bars({ rows, fmt = (n: number) => String(n) }: { rows: [string, number][]; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <ul className="space-y-2">
      {rows.map(([label, v]) => (
        <li key={label} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-2 text-[15px]">
          <span className="truncate text-label-2">{label}</span>
          <div className="h-3 rounded bg-fill"><div className="h-3 rounded bg-accent-fill" style={{ width: `${(v / max) * 100}%` }} /></div>
          <span className="text-right tabular-nums text-label">{fmt(v)}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Insights() {
  const { state } = useStore()
  const c = state.claims
  const byPayer = Object.entries(c.reduce<Record<string, number>>((m, x) => ((m[x.payer] = (m[x.payer] ?? 0) + x.paid), m), {})).sort((a, b) => b[1] - a[1])
  const denialByPayer = Object.entries(c.reduce<Record<string, [number, number]>>((m, x) => {
    if (!['paid', 'denied', 'appealed'].includes(x.status)) return m
    m[x.payer] = m[x.payer] ?? [0, 0]; m[x.payer][1]++; if (x.status !== 'paid') m[x.payer][0]++; return m
  }, {})).map(([p, [d, n]]) => [p, Math.round((d / n) * 100)] as [string, number]).sort((a, b) => b[1] - a[1])
  const past = state.appointments.filter((a) => a.date < state.today)
  const noShow = state.providers.map((p) => {
    const mine = past.filter((a) => a.providerId === p.id && a.status !== 'cancelled')
    return [p.name, Math.round((mine.filter((a) => a.status === 'no-show').length / Math.max(1, mine.length)) * 100)] as [string, number]
  })
  const util = state.providers.map((p) => {
    const mine = state.appointments.filter((a) => a.providerId === p.id && a.date >= state.today && a.date <= addDays(state.today, 4))
    return [p.name, Math.round((mine.filter((a) => a.status !== 'cancelled').length / 60) * 100)] as [string, number]
  })
  const weeks = [-3, -2, -1, 0].map((w) => {
    const from = addDays(state.today, w * 7 - 6), to = addDays(state.today, w * 7)
    return [`Week of ${from.slice(5)}`, state.appointments.filter((a) => a.date >= from && a.date <= to && a.status === 'completed').length] as [string, number]
  })
  const approved = state.queue.filter((q) => q.status === 'approved')

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Insights</h1>
        <p className="text-[15px] text-label-2">The numbers an owner checks weekly, plus what the agents did about them.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Collections by payer (30d)"><Bars rows={byPayer} fmt={money} /></Card>
        <Card title="Denial rate by payer"><Bars rows={denialByPayer} fmt={(n) => `${n}%`} /></Card>
        <Card title="No-show rate by provider"><Bars rows={noShow} fmt={(n) => `${n}%`} /></Card>
        <Card title="Schedule utilization, next 5 days"><Bars rows={util} fmt={(n) => `${n}%`} /></Card>
        <Card title="Completed visits per week"><Bars rows={weeks} /></Card>
        <Card title="Agent impact this session">
          <div className="text-[28px] font-bold leading-[34px] text-[var(--green-text)]">{money(approved.reduce((n, q) => n + q.impact, 0))}</div>
          <p className="text-[15px] text-label-2">estimated revenue protected or recovered from {approved.length} approved actions</p>
          <ul className="mt-3 space-y-1 text-[15px] text-label-2">
            {Object.entries(approved.reduce<Record<string, number>>((m, q) => ((m[q.agent] = (m[q.agent] ?? 0) + 1), m), {})).map(([a, n]) => <li key={a}>{a}: {n}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  )
}
