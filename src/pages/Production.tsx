import { useStore } from '../store'
import { useLookups, fmtTime } from '../lookups'
import { Card, Dot, Stat, money, type Tone } from '../components/ui'
import { committedMl } from '../agents/scanInventory'
import { Icon } from '../components/icons'

const JOB_TONE: Record<string, Tone> = { queued: 'slate', printing: 'blue', 'post-processing': 'amber', done: 'green', failed: 'red' }

export default function Production() {
  const { state } = useStore()
  const L = useLookups()
  const apptById = L.appointment
  const todayJobs = state.printJobs.filter((j) => apptById.get(j.appointmentId)?.date === state.today).sort((a, b) => a.start.localeCompare(b.start))
  const past = state.printJobs.filter((j) => (apptById.get(j.appointmentId)?.date ?? '') < state.today)
  const successRate = past.length ? Math.round((past.filter((j) => j.status === 'done').length / past.length) * 100) : 100
  const printed = state.claims.filter((c) => c.materialCost > 0)
  const marginByCdt = state.procedures.filter((p) => p.print).map((p) => {
    const resin = state.resins.find((r) => r.id === p.print!.resinId)!
    const material = Math.round(p.print!.ml * resin.costPerMl)
    const chair = Math.round((p.minutes / 60) * 180) // loaded chair cost per hour, demo assumption
    const labAlt = p.cdt === 'D2740' ? 220 : p.cdt === 'D9944' ? 95 : p.cdt === 'D6190' ? 140 : 60
    return { ...p, material, chair, margin: p.fee - material - chair, labAlt, done: past.filter((j) => j.cdt === p.cdt && j.status === 'done').length }
  })
  const materialSpend = printed.reduce((n, c) => n + c.materialCost, 0)
  const printedRevenue = printed.reduce((n, c) => n + c.amount, 0)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Production</h1>
        <p className="mt-1 text-[15px] text-label-2">SprintRay printers, resin and chairside cases, planned together with the schedule.</p>
      </header>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Prints today" value={todayJobs.length} hint={`${todayJobs.filter((j) => j.status === 'queued').length} still queued`} tone="warm" icon={<Icon name="production" size={18} />} />
        <Stat label="Print success (30d)" value={`${successRate}%`} hint={`${past.filter((j) => j.status === 'failed').length} failed of ${past.length}`} tone={successRate < 93 ? 'bad' : 'good'} icon={<Icon name="check" size={18} />} />
        <Stat label="Printed revenue (30d)" value={money(printedRevenue)} hint={`${printed.length} cases`} tone="good" icon={<Icon name="revenue" size={18} />} />
        <Stat label="Material spend (30d)" value={money(materialSpend)} hint={`${printedRevenue ? Math.round((materialSpend / printedRevenue) * 100) : 0}% of printed revenue`} tone="info" icon={<Icon name="insights" size={18} />} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Today’s print schedule" className="lg:col-span-3">
          <ul className="-mx-4 -my-4 divide-y divide-separator">
            {state.printers.map((pr) => {
              const jobs = todayJobs.filter((j) => j.printerId === pr.id)
              return (
                <li key={pr.id} className="px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div><span className="text-[15px] font-medium text-label">{pr.name}</span> <span className="text-[13px] text-label-3">{pr.model} · {L.location.get(pr.locationId)?.name}</span></div>
                    <Dot tone={pr.status === 'maintenance' ? 'red' : pr.status === 'printing' ? 'blue' : 'green'}>{pr.status}</Dot>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {jobs.map((j) => {
                      const a = apptById.get(j.appointmentId)
                      return (
                        <li key={j.id} className="flex items-center gap-3 text-[13px]">
                          <span className="w-16 tabular-nums text-label-2">{fmtTime(j.start)}</span>
                          <span className="flex-1 truncate text-label">{L.patient.get(a?.patientId ?? '')?.name} · {state.procedures.find((p) => p.cdt === j.cdt)?.name.replace(' (printed)', '')}</span>
                          <span className="text-label-3">{j.minutes} min · {j.ml} ml</span>
                          <Dot tone={JOB_TONE[j.status]}>{j.status}</Dot>
                        </li>
                      )
                    })}
                    {jobs.length === 0 && <li className="text-[13px] text-label-3">No jobs today</li>}
                  </ul>
                </li>
              )
            })}
          </ul>
        </Card>
        <Card title="Resin inventory" className="lg:col-span-2">
          <ul className="space-y-3">
            {state.resins.map((r) => {
              const committed = committedMl(state, r.id)
              const perDay = r.mlUsed30d / 30
              const spare = r.mlOnHand - committed
              const days = spare <= 0 ? 0 : perDay ? Math.floor(spare / perDay) : 99
              const pct = Math.min(100, Math.round((r.mlOnHand / (r.mlReorderPoint * 3)) * 100))
              return (
                <li key={r.id}>
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span className="font-medium text-label">{r.name}</span>
                    <span className={days <= 7 ? 'font-medium text-[var(--red-text)]' : 'text-label-2'}>{spare <= 0 ? `short by ${-spare} ml` : `${days} days left`}</span>
                  </div>
                  <div className="mt-1 h-2 rounded bg-fill"><div className="h-2 rounded" style={{ width: `${pct}%`, background: days <= 7 ? 'var(--red-dot)' : days <= 14 ? 'var(--orange-dot)' : 'var(--green-dot)' }} /></div>
                  <div className="mt-0.5 text-[12px] text-label-3">{r.mlOnHand} ml on hand · {committed} ml queued this week · {Math.round(perDay)} ml/day · reorder at {r.mlReorderPoint} ml</div>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>
      <Card title="Margin per printed procedure" right={<span className="text-[13px] text-label-3">fee minus resin and loaded chair time; lab alternative shown for comparison</span>}>
        <table className="w-full text-[15px]">
          <thead className="text-left text-[13px] text-label-3"><tr className="border-b border-separator"><th className="py-2">CDT</th><th>Procedure</th><th>Fee</th><th>Resin</th><th>Chair</th><th>Margin</th><th>vs lab</th><th>Cases (30d)</th></tr></thead>
          <tbody className="divide-y divide-separator">
            {marginByCdt.map((p) => (
              <tr key={p.cdt}>
                <td className="py-2 font-mono text-[13px]">{p.cdt}</td><td>{p.name.replace(' (printed)', '')}</td><td className="tabular-nums">{money(p.fee)}</td>
                <td className="tabular-nums text-label-2">{money(p.material)}</td><td className="tabular-nums text-label-2">{money(p.chair)}</td>
                <td className="tabular-nums font-medium" style={{ color: p.margin > 0 ? 'var(--green-text)' : 'var(--red-text)' }}>{money(p.margin)}</td>
                <td className="tabular-nums text-label-2">+{money(p.labAlt - p.material)}/case</td><td className="tabular-nums">{p.done}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Scans captured today">
        <ul className="space-y-1 text-[15px]">
          {state.scans.filter((s) => s.capturedAt.startsWith(state.today)).map((s) => (
            <li key={s.id} className="flex items-center justify-between">
              <span className="text-label">{L.patient.get(s.patientId)?.name} · {s.device} · {s.capturedAt.slice(11)}</span>
              <Dot tone={s.attached ? 'green' : 'amber'}>{s.attached ? 'on chart' : 'not attached'}</Dot>
            </li>
          ))}
          {state.scans.filter((s) => s.capturedAt.startsWith(state.today)).length === 0 && <li className="text-label-3">No scans yet today.</li>}
        </ul>
      </Card>
      <p className="text-[12px] text-label-3">Chair cost is a demo assumption of $180 per loaded hour. Lab alternative prices are typical outsourced lab fees.</p>
    </div>
  )
}
