import type { Appointment, Claim, Eligibility, Patient, Provider, WaitlistEntry } from '../types'
import { addDays, int, pick, rnd } from './random'

const TYPES = ['Office visit', 'Follow-up', 'Annual physical', 'New patient', 'Procedure', 'Telehealth']
const SLOTS = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00']

export function makeAppointments(today: string, patients: Patient[], providers: Provider[]): Appointment[] {
  const out: Appointment[] = []
  let n = 0
  for (let d = -21; d <= 14; d++) {
    const date = addDays(today, d)
    const dow = new Date(date + 'T12:00:00').getDay()
    if (dow === 0 || dow === 6) continue
    for (const prov of providers) {
      const used = new Set<string>()
      const count = int(7, 12)
      for (let i = 0; i < count; i++) {
        const time = pick(SLOTS)
        if (used.has(time)) continue
        used.add(time)
        const past = d < 0
        const r = rnd()
        const status = past ? (r < 0.11 ? 'no-show' : r < 0.17 ? 'cancelled' : 'completed')
          : r < 0.06 ? 'cancelled' : d === 0 && time < '11:00' ? 'checked-in' : rnd() < 0.6 ? 'confirmed' : 'scheduled'
        const e = rnd()
        const eligibility: Eligibility = past ? 'verified' : e < 0.78 ? 'verified' : e < 0.88 ? 'unknown' : e < 0.95 ? 'inactive' : 'needs-auth'
        out.push({
          id: `appt-${++n}`,
          patientId: pick(patients).id,
          providerId: prov.id,
          locationId: pick(prov.locationIds),
          date, time, minutes: rnd() < 0.3 ? 30 : 15,
          type: pick(TYPES), status, eligibility,
        })
      }
    }
  }
  return out
}

const DENIALS: [string, string][] = [
  ['CO-197', 'Precertification/authorization absent'],
  ['CO-16', 'Claim lacks information or has submission errors'],
  ['CO-4', 'Procedure code inconsistent with modifier'],
  ['CO-29', 'Time limit for filing has expired'],
  ['CO-11', 'Diagnosis inconsistent with procedure'],
  ['PR-27', 'Expenses incurred after coverage terminated'],
]
const CPTS = ['99213', '99214', '99215', '99203', '99204', '93000', '17110', '99396']

export function makeClaims(today: string, appts: Appointment[], patients: Patient[]): Claim[] {
  const byId = new Map(patients.map((p) => [p.id, p]))
  return appts
    .filter((a) => a.status === 'completed')
    .map((a, i) => {
      const amount = int(95, 420)
      const age = -Math.round((new Date(a.date + 'T12:00:00').getTime() - new Date(today + 'T12:00:00').getTime()) / 86400000)
      const r = rnd()
      let status: Claim['status'] = 'submitted'
      if (age < 2) status = r < 0.5 ? 'draft' : 'scrubbed'
      else if (r < 0.08) status = 'denied'
      else if (age > 10 && r < 0.75) status = 'paid'
      const denial = status === 'denied' ? pick(DENIALS) : undefined
      return {
        id: `clm-${i + 1}`,
        patientId: a.patientId,
        providerId: a.providerId,
        payer: byId.get(a.patientId)!.payer,
        dos: a.date, cpt: pick(CPTS), amount,
        paid: status === 'paid' ? Math.round(amount * (0.55 + rnd() * 0.35)) : 0,
        status,
        submitted: status === 'draft' ? undefined : addDays(a.date, int(1, 3)),
        denialCode: denial?.[0], denialReason: denial?.[1],
      }
    })
}

export function makeWaitlist(today: string, patients: Patient[], providers: Provider[]): WaitlistEntry[] {
  return Array.from({ length: 14 }, (_, i) => ({
    id: `wl-${i + 1}`, patientId: pick(patients).id, providerId: pick(providers).id, since: addDays(today, -int(1, 30)),
  }))
}
