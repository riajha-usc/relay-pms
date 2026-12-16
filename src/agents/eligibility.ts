import type { Agent } from './types'
import { daysBetween } from '../data/random'

/** Checks coverage before the patient arrives, not after the claim denies. */
export const eligibilitySentinel: Agent = {
  name: 'Eligibility Sentinel',
  purpose: 'Flags upcoming visits whose coverage is inactive, unverified, or needs prior authorization.',
  run(s) {
    const pts = new Map(s.patients.map((p) => [p.id, p]))
    return s.appointments
      .filter((a) => a.date >= s.today && daysBetween(s.today, a.date) <= 3)
      .filter((a) => a.eligibility !== 'verified' && !['cancelled', 'completed', 'no-show'].includes(a.status))
      .map((a) => {
        const p = pts.get(a.patientId)!
        const days = daysBetween(s.today, a.date)
        const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`
        const refs = [{ kind: 'appointment' as const, id: a.id }, { kind: 'patient' as const, id: p.id }]
        if (a.eligibility === 'needs-auth')
          return {
            agent: this.name, severity: 'high' as const, impact: 260, refs,
            title: `Prior auth missing for ${p.name} (${a.type}, ${when})`,
            rationale: `${p.payer} requires authorization for this service. Visits billed without it deny under CO-197 and are rarely overturned.`,
            action: 'Submit prior-auth request via payer FHIR API and hold the slot',
          }
        if (a.eligibility === 'inactive')
          return {
            agent: this.name, severity: 'high' as const, impact: 180, refs,
            title: `Coverage inactive: ${p.name} (${when})`,
            rationale: `270/271 check returned inactive for ${p.payer} member ${p.memberId}. Collect updated insurance or set self-pay before the visit.`,
            action: 'Text patient to update insurance before arrival',
          }
        return {
          agent: this.name, severity: 'medium' as const, impact: 60, refs,
          title: `Eligibility not yet verified: ${p.name} (${when})`,
          rationale: `No eligibility response on file for ${p.payer}. Re-running the check now avoids a front-desk scramble at check-in.`,
          action: 'Re-run real-time eligibility check',
        }
      })
  },
}
