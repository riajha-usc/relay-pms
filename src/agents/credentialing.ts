import type { Agent } from './types'
import { daysBetween } from '../data/random'

/** Credentialing gaps stop revenue silently; surface them weeks ahead. */
export const credentialingWatchdog: Agent = {
  name: 'Credentialing Watchdog',
  purpose: 'Tracks licenses, DEA certificates and payer enrollments and warns before a gap blocks billing.',
  run(s) {
    const out = []
    for (const p of s.providers) {
      const upcoming = s.appointments.filter((a) => a.providerId === p.id && a.date >= s.today).length
      const exposure = upcoming * 160
      const lic = daysBetween(s.today, p.licenseExpires)
      if (lic <= 45)
        out.push({
          agent: this.name, severity: 'high' as const, impact: exposure,
          title: `${p.name}: state license expires in ${lic} days`,
          rationale: `${upcoming} visits are booked for this provider after today. Claims with a lapsed license deny and are not recoverable.`,
          action: 'Open renewal task and notify provider; block scheduling past expiry',
          refs: [{ kind: 'provider' as const, id: p.id }],
        })
      const dea = daysBetween(s.today, p.deaExpires)
      if (dea <= 30)
        out.push({
          agent: this.name, severity: 'high' as const, impact: exposure * 0.3,
          title: `${p.name}: DEA certificate expires in ${dea} days`,
          rationale: 'E-prescribing of controlled substances stops the day the DEA registration lapses.',
          action: 'Start DEA renewal and attach confirmation to provider file',
          refs: [{ kind: 'provider' as const, id: p.id }],
        })
      for (const e of p.enrollments) {
        if (e.status === 'active') continue
        out.push({
          agent: this.name, severity: e.status === 'expired' ? ('high' as const) : ('medium' as const),
          impact: upcoming * 0.2 * 160,
          title: `${p.name}: ${e.payer} enrollment ${e.status}`,
          rationale: `Roughly a fifth of this provider’s visits are ${e.payer}. Until enrollment is ${e.status === 'expired' ? 'renewed' : 'approved'}, those claims deny or must be held.`,
          action: e.status === 'expired' ? 'Submit re-enrollment and hold affected claims' : 'Follow up with payer enrollment desk',
          refs: [{ kind: 'provider' as const, id: p.id }],
        })
      }
    }
    return out
  },
}
