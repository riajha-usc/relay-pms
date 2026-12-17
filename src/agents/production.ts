import type { Agent } from './types'
import type { State } from '../types'
import { daysBetween } from '../data/random'
import { committedMl } from './scanInventory'

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const fmt = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/** True when another job on the same printer overlaps the window. */
function printerBusy(s: State, printerId: string, date: string, start: number, end: number, selfId: string) {
  const dates = new Map(s.appointments.map((a) => [a.id, a.date]))
  return s.printJobs.some((j) => j.id !== selfId && j.printerId === printerId && dates.get(j.appointmentId) === date && j.status !== 'failed' &&
    toMin(j.start) < end && toMin(j.start) + j.minutes > start)
}

/** Chairside scheduling meets printer capacity: every printed procedure needs a free printer, enough resin and a realistic chair block. */
export const printCapacityPlanner: Agent = {
  name: 'Print Capacity Planner',
  purpose: 'Checks printer availability, resin on hand and wash/cure time for every printed procedure in the next 3 days; proposes a reservation or a fix.',
  run(s) {
    const pts = new Map(s.patients.map((p) => [p.id, p]))
    const procs = new Map(s.procedures.map((p) => [p.cdt, p]))
    const resin = new Map(s.resins.map((r) => [r.id, r]))
    const printerById = new Map(s.printers.map((p) => [p.id, p]))
    const out = []
    for (const a of s.appointments) {
      const d = daysBetween(s.today, a.date)
      if (d < 0 || d > 3 || ['cancelled', 'completed', 'no-show'].includes(a.status) || !a.printJobId) continue
      const job = s.printJobs.find((j) => j.id === a.printJobId)
      const proc = procs.get(a.cdt ?? '')
      if (!job || !proc?.print || job.status !== 'queued') continue
      const print = proc.print
      const p = pts.get(a.patientId)!
      const printer = printerById.get(job.printerId)!
      const r = resin.get(job.resinId)!
      const start = toMin(job.start), end = start + job.minutes
      const when = d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`
      const refs = [{ kind: 'appointment' as const, id: a.id }, { kind: 'printJob' as const, id: job.id }, { kind: 'printer' as const, id: printer.id }]
      if (printer.status === 'maintenance' || printerBusy(s, printer.id, a.date, start, end, job.id)) {
        const alt = s.printers.find((x) => x.id !== printer.id && x.locationId === a.locationId && x.model === print.model && x.status !== 'maintenance' && !printerBusy(s, x.id, a.date, start, end, job.id))
        out.push({
          agent: this.name, severity: 'high' as const, impact: proc.fee, refs,
          title: `${proc.name.replace(' (printed)', '')} for ${p.name} ${when}: ${printer.name} is ${printer.status === 'maintenance' ? 'down for maintenance' : 'already booked'} at ${job.start}`,
          rationale: `The ${print.model} job needs ${print.printMinutes} min print + ${print.postMinutes} min wash/cure. ${alt ? `${alt.name} is free in that window.` : 'No other printer of this model is free; the visit would run over or become a two-visit procedure.'}`,
          action: alt ? `Move the job to ${alt.name} and keep the chair block` : `Offer the patient the next free slot or convert to a lab-made restoration`,
        })
        continue
      }
      const committed = committedMl(s, r.id)
      if (r.mlOnHand - committed < 0)
        out.push({
          agent: this.name, severity: 'high' as const, impact: proc.fee, refs: [...refs, { kind: 'resin' as const, id: r.id }],
          title: `${proc.name.replace(' (printed)', '')} for ${p.name} ${when}: not enough ${r.name} for all queued jobs`,
          rationale: `${r.mlOnHand} ml on hand, ${committed} ml committed to queued jobs. This case would be the one that runs dry.`,
          action: 'Expedite a resin order and hold the slot; reschedule if delivery misses',
        })
      else if (d === 0)
        out.push({
          agent: this.name, severity: 'low' as const, impact: 0, refs,
          title: `Reserve ${printer.name} ${job.start} to ${fmt(end)} for ${p.name}'s ${proc.name.replace(' (printed)', '')}`,
          rationale: `Chair time is blocked for ${proc.minutes} min, which covers scan, design, ${print.printMinutes} min print and ${print.postMinutes} min wash/cure. Resin available (${r.mlOnHand - committed} ml spare after queued jobs).`,
          action: 'Confirm the printer reservation and pre-stage the resin',
        })
    }
    return out
  },
}
