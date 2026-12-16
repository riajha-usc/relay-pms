import type { Agent } from './types'
import { daysBetween } from '../data/random'

const PLAYBOOK: Record<string, { action: string; why: string; odds: number }> = {
  'CO-197': { action: 'Request retro-authorization, then appeal with clinical notes', why: 'Retro-auth is granted by most payers when medical necessity is documented within 30 days.', odds: 0.55 },
  'CO-16': { action: 'Correct missing data and resubmit as corrected claim (frequency code 7)', why: 'Pure data defects. Fix at the source and resubmit; no appeal needed.', odds: 0.9 },
  'CO-4': { action: 'Review modifier against NCCI edits and resubmit', why: 'Usually a missing -25 or -59. Coding fix recovers the full allowed amount.', odds: 0.8 },
  'CO-29': { action: 'Write off unless proof of timely filing exists', why: 'Timely-filing denials are rarely overturned. Spend effort elsewhere.', odds: 0.1 },
  'CO-11': { action: 'Re-link diagnosis pointer and resubmit', why: 'Diagnosis-procedure mismatch is a pointer error more often than a coding one.', odds: 0.75 },
  'PR-27': { action: 'Re-verify coverage; bill secondary or patient', why: 'Coverage ended before DOS. Eligibility should have caught this pre-visit.', odds: 0.3 },
}

/** Works denials by expected value instead of by arrival order. */
export const denialResolver: Agent = {
  name: 'Denial Resolver',
  purpose: 'Classifies each denial, picks the playbook with the best expected recovery, and drafts the appeal.',
  run(s) {
    const pts = new Map(s.patients.map((p) => [p.id, p]))
    return s.claims
      .filter((c) => c.status === 'denied')
      .map((c) => {
        const play = PLAYBOOK[c.denialCode ?? ''] ?? { action: 'Review manually', why: 'Unmapped denial code.', odds: 0.4 }
        const ev = c.amount * play.odds
        return {
          agent: this.name,
          severity: ev > 200 ? ('high' as const) : ev > 80 ? ('medium' as const) : ('low' as const),
          impact: ev,
          title: `${c.denialCode}: ${c.payer} denied $${c.amount} for ${pts.get(c.patientId)!.name}`,
          rationale: `${c.denialReason}. ${play.why} Expected recovery ≈ $${Math.round(ev)} (${Math.round(play.odds * 100)}% × $${c.amount}).`,
          action: play.action,
          refs: [{ kind: 'claim' as const, id: c.id }, { kind: 'patient' as const, id: c.patientId }],
        }
      })
      .sort((a, b) => b.impact - a.impact)
  },
}

/** Chases claims the payer has gone quiet on. */
export const arChaser: Agent = {
  name: 'A/R Chaser',
  purpose: 'Finds submitted claims with no payer response after 21 days and queues status inquiries.',
  run(s) {
    return s.claims
      .filter((c) => c.status === 'submitted' && c.submitted && daysBetween(c.submitted, s.today) > 21)
      .slice(0, 8)
      .map((c) => ({
        agent: this.name, severity: 'low' as const, impact: c.amount * 0.2,
        title: `No response from ${c.payer} in ${daysBetween(c.submitted!, s.today)} days ($${c.amount})`,
        rationale: `Claim submitted ${c.submitted}. Silent claims past 21 days are often stuck or lost; a 276/277 status inquiry costs nothing.`,
        action: 'Send claim status inquiry (276) and set 7-day follow-up',
        refs: [{ kind: 'claim' as const, id: c.id }],
      }))
  },
}
