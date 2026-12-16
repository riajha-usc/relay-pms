import type { Agent } from './types'
import { daysBetween } from '../data/random'

/** Refills cancelled slots from the waitlist instead of leaving them empty. */
export const waitlistBackfill: Agent = {
  name: 'Waitlist Backfill',
  purpose: 'Matches cancelled slots in the next two days to waitlisted patients for the same provider.',
  run(s) {
    const pts = new Map(s.patients.map((p) => [p.id, p]))
    const provs = new Map(s.providers.map((p) => [p.id, p]))
    const used = new Set<string>()
    const out = []
    for (const a of s.appointments) {
      if (a.status !== 'cancelled' || a.date < s.today || daysBetween(s.today, a.date) > 2) continue
      const w = s.waitlist.find((w) => w.providerId === a.providerId && !used.has(w.id))
      if (!w) continue
      used.add(w.id)
      const p = pts.get(w.patientId)!
      out.push({
        agent: this.name, severity: 'medium' as const, impact: 165,
        title: `Offer ${a.date} ${a.time} with ${provs.get(a.providerId)!.name} to ${p.name}`,
        rationale: `Slot was cancelled. ${p.name} has waited since ${w.since} for this provider. Unfilled slots are lost revenue and longer waits.`,
        action: 'Send SMS offer; book on reply, release the hold after 2 hours',
        refs: [{ kind: 'appointment' as const, id: a.id }, { kind: 'patient' as const, id: p.id }],
      })
    }
    return out
  },
}

/** Predicts no-shows and asks for a cheap confirmation before the slot is wasted. */
export const noShowGuard: Agent = {
  name: 'No-show Guard',
  purpose: 'Scores tomorrow’s visits for no-show risk and proposes confirmation or overbooking.',
  run(s) {
    const pts = new Map(s.patients.map((p) => [p.id, p]))
    return s.appointments
      .filter((a) => daysBetween(s.today, a.date) === 1 && a.status === 'scheduled')
      .map((a) => ({ a, p: pts.get(a.patientId)! }))
      .filter(({ p }) => p.noShowRisk >= 0.45)
      .sort((x, y) => y.p.noShowRisk - x.p.noShowRisk)
      .slice(0, 6)
      .map(({ a, p }) => ({
        agent: this.name, severity: 'low' as const, impact: 140,
        title: `${Math.round(p.noShowRisk * 100)}% no-show risk: ${p.name} tomorrow ${a.time}`,
        rationale: `Unconfirmed visit, prior no-shows, and a ${a.minutes}-minute slot. A personal confirmation message cuts no-shows roughly in half for this profile.`,
        action: 'Send confirmation request; open slot to waitlist if no reply by 5pm',
        refs: [{ kind: 'appointment' as const, id: a.id }, { kind: 'patient' as const, id: p.id }],
      }))
  },
}
