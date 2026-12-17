import type { Agent } from './types'
import type { State } from '../types'
import { daysBetween } from '../data/random'

/** Resin committed to queued jobs in the next 7 days. */
export function committedMl(s: State, resinId: string): number {
  const dates = new Map(s.appointments.map((a) => [a.id, a.date]))
  return s.printJobs.filter((j) => j.resinId === resinId && j.status === 'queued' && daysBetween(s.today, dates.get(j.appointmentId) ?? s.today) <= 7).reduce((n, j) => n + j.ml, 0)
}

/** Scan-to-billing in one flow: a captured scan should land on the chart and become a claim with the right CDT code and material cost. */
export const scanToClaim: Agent = {
  name: 'Scan to Claim',
  purpose: 'Attaches new Foundation/ScanOS scans to the chart and generates the CDT claim with material cost for the treatment plan.',
  run(s) {
    const pts = new Map(s.patients.map((p) => [p.id, p]))
    const procs = new Map(s.procedures.map((p) => [p.cdt, p]))
    const appts = new Map(s.appointments.map((a) => [a.id, a]))
    const claimed = new Set(s.claims.map((c) => `${c.patientId}|${c.dos}|${c.cdt}`))
    const out = []
    for (const scan of s.scans) {
      if (scan.attached) continue
      const a = appts.get(scan.appointmentId)
      if (!a) continue
      const p = pts.get(scan.patientId)!
      const proc = procs.get(a.cdt ?? '')
      const resin = proc?.print ? s.resins.find((r) => r.id === proc.print!.resinId) : undefined
      const material = proc?.print && resin ? Math.round(proc.print.ml * resin.costPerMl) : 0
      const hasClaim = claimed.has(`${a.patientId}|${a.date}|${a.cdt}`)
      out.push({
        agent: this.name, severity: 'medium' as const, impact: proc?.fee ?? 0,
        refs: [{ kind: 'scan' as const, id: scan.id }, { kind: 'appointment' as const, id: a.id }, { kind: 'patient' as const, id: p.id }],
        title: `${scan.device} scan for ${p.name} (${(proc?.name ?? a.type).replace(' (printed)', '')}) is not on the chart yet`,
        rationale: `Captured ${scan.capturedAt}. ${hasClaim ? 'A claim exists but has no scan attached.' : `No claim yet. Treatment plan maps to ${a.cdt} at $${proc?.fee ?? 0}${material ? `, material cost $${material} (${proc!.print!.ml} ml ${resin!.name})` : ''}.`} Payers deny ${a.cdt} without the attachment (CO-16).`,
        action: hasClaim ? 'Attach scan to the chart and the open claim' : `Attach scan and create claim ${a.cdt} with the scan as supporting documentation`,
      })
    }
    return out
  },
}

/** Proactive inventory: live resin usage from the SprintRay cloud decides when to reorder, before a case runs dry. */
export const resinInventory: Agent = {
  name: 'Resin Inventory',
  purpose: 'Projects days of resin left from 30-day usage plus queued jobs and proposes reorders before the reorder point is crossed.',
  run(s) {
    return s.resins.flatMap((r) => {
      const committed = committedMl(s, r.id)
      const perDay = r.mlUsed30d / 30
      const spare = r.mlOnHand - committed
      const daysLeft = spare <= 0 ? 0 : perDay > 0 ? Math.floor(spare / perDay) : 99
      if (r.mlOnHand - committed > r.mlReorderPoint && daysLeft > 10) return []
      const bottles = Math.max(1, Math.ceil((r.mlReorderPoint * 2 - (r.mlOnHand - committed)) / 1000))
      const revenueAtRisk = s.procedures.filter((p) => p.print?.resinId === r.id).reduce((n, p) => n + p.fee, 0) * Math.max(0, 3 - Math.min(3, daysLeft / 5))
      return [{
        agent: this.name, severity: daysLeft <= 5 ? ('high' as const) : ('medium' as const), impact: Math.round(revenueAtRisk),
        refs: [{ kind: 'resin' as const, id: r.id }],
        title: spare <= 0 ? `${r.name}: short by ${-spare} ml for this week's queued cases` : `${r.name}: about ${daysLeft} days left at current usage`,
        rationale: `${r.mlOnHand} ml on hand, ${committed} ml committed to jobs in the next 7 days, ${Math.round(perDay)} ml/day over the last 30 days (from the SprintRay cloud usage feed). Reorder point is ${r.mlReorderPoint} ml; typical delivery is 3 to 5 days.`,
        action: `Order ${bottles} × 1 L ${r.name} now`,
      }]
    })
  },
}
