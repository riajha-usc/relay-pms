import { useStore } from '../store'
import { Card, hue, money } from '../components/ui'
import { addDays } from '../data/random'

/** Horizontal bars with one colour per row, so series are distinguishable at a glance. */
function Bars({ rows, fmt = (n: number) => String(n), mono }: { rows: [string, number][]; fmt?: (n: number) => string; mono?: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]))
  return (
    <ul className="space-y-2.5">
      {rows.map(([label, v]) => (
        <li key={label} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3 text-[14px]">
          <span className="truncate text-label-2">{label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-fill"><div className="h-full rounded-full transition-[width]" style={{ width: `${(v / max) * 100}%`, background: mono ?? hue(label) }} /></div>
          <span className="text-right font-medium tabular-nums text-label">{fmt(v)}</span>
        </li>
      ))}
    </ul>
  )
}

/** Simple SVG donut with a legend. */
function Donut({ rows }: { rows: [string, number][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0) || 1
  let acc = 0
  const r = 42, c = 2 * Math.PI * r
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="h-32 w-32 shrink-0 -rotate-90">
        {rows.map(([label, v]) => {
          const len = (v / total) * c, off = acc; acc += len
          return <circle key={label} cx="50" cy="50" r={r} fill="none" stroke={hue(label)} strokeWidth="14" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} />
        })}
      </svg>
      <ul className="min-w-0 flex-1 space-y-1 text-[13px]">
        {rows.map(([label, v]) => (
          <li key={label} className="flex items-center gap-2 text-label-2"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: hue(label) }} /><span className="truncate">{label}</span><span className="ml-auto pl-3 tabular-nums text-label">{Math.round((v / total) * 100)}%</span></li>
        ))}
      </ul>
    </div>
  )
}

export default function Insights() {
  const { state } = useStore()
  const c = state.claims
  const byPayer = Object.entries(c.reduce<Record<string, number>>((m, x) => ((m[x.payer] = (m[x.payer] ?? 0) + x.paid), m), {})).sort((a, b) => b[1] - a[1]) as [string, number][]
  const denialByPayer = Object.entries(c.reduce<Record<string, [number, number]>>((m, x) => {
    if (['draft', 'scrubbed'].includes(x.status)) return m
    m[x.payer] = m[x.payer] ?? [0, 0]; m[x.payer][1]++; if (x.status === 'denied' || x.status === 'appealed') m[x.payer][0]++; return m
  }, {})).map(([p, [d, n]]) => [p, Math.round((d / n) * 100)] as [string, number]).sort((a, b) => b[1] - a[1])
  const past = state.appointments.filter((a) => a.date < state.today)
  const short = (n: string) => n.replace(/,.*$/, '')
  const noShow = state.providers.map((p) => {
    const mine = past.filter((a) => a.providerId === p.id && a.status !== 'cancelled')
    return [short(p.name), Math.round((mine.filter((a) => a.status === 'no-show').length / Math.max(1, mine.length)) * 100)] as [string, number]
  })
  const util = state.providers.map((p) => {
    const mine = state.appointments.filter((a) => a.providerId === p.id && a.date >= state.today && a.date <= addDays(state.today, 4))
    return [short(p.name), Math.round((mine.filter((a) => a.status !== 'cancelled').length / 60) * 100)] as [string, number]
  })
  const weeks = [-3, -2, -1, 0].map((w) => {
    const from = addDays(state.today, w * 7 - 6), to = addDays(state.today, w * 7)
    return [`Week of ${from.slice(5)}`, state.appointments.filter((a) => a.date >= from && a.date <= to && a.status === 'completed').length] as [string, number]
  })
  const printedRev = c.filter((x) => x.materialCost > 0).reduce((n, x) => n + x.amount, 0)
  const mix: [string, number][] = [['Printed in-house', printedRev], ['Other procedures', c.reduce((n, x) => n + x.amount, 0) - printedRev]]
  const approved = state.queue.filter((q) => q.status === 'approved')
  const byAgent = Object.entries(approved.reduce<Record<string, number>>((m, q) => ((m[q.agent] = (m[q.agent] ?? 0) + q.impact), m), {})).sort((a, b) => b[1] - a[1]) as [string, number][]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Insights</h1>
        <p className="mt-1 text-[15px] text-label-2">The numbers an owner checks weekly, plus what the agents did about them.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Agent impact this session">
          <div className="text-[34px] font-bold leading-10 tracking-tight" style={{ color: 'var(--green-text)' }}>{money(approved.reduce((n, q) => n + q.impact, 0))}</div>
          <p className="text-[13px] text-label-2">protected or recovered from {approved.length} approved actions</p>
          <div className="mt-4">{byAgent.length ? <Bars rows={byAgent} fmt={money} /> : <p className="text-[13px] text-label-3">Approve items in the Work Queue to see impact by agent.</p>}</div>
        </Card>
        <Card title="Revenue mix (30d)"><Donut rows={mix} /></Card>
        <Card title="Payer mix by collections (30d)"><Donut rows={byPayer.slice(0, 5)} /></Card>
        <Card title="Collections by payer (30d)"><Bars rows={byPayer} fmt={money} /></Card>
        <Card title="Denial rate by payer"><Bars rows={denialByPayer} fmt={(n) => `${n}%`} /></Card>
        <Card title="No-show rate by provider"><Bars rows={noShow} fmt={(n) => `${n}%`} mono="var(--c5)" /></Card>
        <Card title="Schedule utilization, next 5 days"><Bars rows={util} fmt={(n) => `${n}%`} mono="var(--c1)" /></Card>
        <Card title="Completed visits per week"><Bars rows={weeks} mono="var(--c2)" /></Card>
      </div>
    </div>
  )
}
