import type { Appointment, Claim, Eligibility, Patient, Provider, WaitlistEntry } from '../types'
import { addDays, int, pick, rnd } from './random'
import { procedures } from './production'

// Weighted mix: hygiene and exams dominate, printed procedures are a steady minority.
const MIX = ['D1110', 'D1110', 'D0120', 'D0120', 'D0274', 'D2392', 'D2392', 'D2740', 'D2740', 'D9944', 'D6190', 'D2799', 'D7140', 'D8090']
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function makeAppointments(today: string, patients: Patient[], providers: Provider[]): Appointment[] {
  const out: Appointment[] = []
  let n = 0
  for (let d = -21; d <= 14; d++) {
    const date = addDays(today, d)
    const dow = new Date(date + 'T12:00:00').getDay()
    if (dow === 0 || dow === 6) continue
    for (const prov of providers) {
      // Walk the day sequentially so visits never overlap; lunch 12:00 to 13:00; occasional gaps.
      let clock = 8 * 60
      while (clock < 16 * 60 + 30) {
        if (clock >= 12 * 60 && clock < 13 * 60) { clock = 13 * 60; continue }
        if (rnd() < 0.15) { clock += 15; continue }
        const time = hhmm(clock)
        const past = d < 0
        const r = rnd()
        const status = past ? (r < 0.11 ? 'no-show' : r < 0.17 ? 'cancelled' : 'completed')
          : r < 0.06 ? 'cancelled' : d === 0 && time < '11:00' ? 'checked-in' : rnd() < 0.6 ? 'confirmed' : 'scheduled'
        const e = rnd()
        const eligibility: Eligibility = past ? 'verified' : e < 0.78 ? 'verified' : e < 0.88 ? 'unknown' : e < 0.95 ? 'inactive' : 'needs-auth'
        const code = prov.specialty === 'Hygiene' ? 'D1110' : pick(MIX)
        const proc = procedures.find((x) => x.cdt === code)!
        out.push({
          id: `appt-${++n}`,
          patientId: pick(patients).id,
          providerId: prov.id,
          locationId: pick(prov.locationIds),
          date, time, minutes: proc.minutes,
          type: proc.name, cdt: proc.cdt, status, eligibility,
        })
        clock += proc.minutes + (rnd() < 0.5 ? 0 : 15)
      }
    }
  }
  return out
}

const DENIALS: [string, string][] = [
  ['CO-197', 'Pre-authorization absent (crown, guard or implant guide)'],
  ['CO-16', 'Claim lacks information: missing tooth number or x-ray attachment'],
  ['CO-4', 'Procedure code inconsistent with documentation'],
  ['CO-29', 'Time limit for filing has expired'],
  ['CO-119', 'Benefit maximum for this period has been reached'],
  ['PR-27', 'Expenses incurred after coverage terminated'],
]

export function makeClaims(today: string, appts: Appointment[], patients: Patient[]): Claim[] {
  const byId = new Map(patients.map((p) => [p.id, p]))
  return appts
    .filter((a) => a.status === 'completed')
    .map((a, i) => {
      const proc = procedures.find((x) => x.cdt === a.cdt)!
      const amount = proc.fee || int(60, 120)
      const materialCost = proc.print ? Math.round(proc.print.ml * 0.5 * (1 + rnd() * 0.3)) : 0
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
        dos: a.date, cdt: a.cdt!, amount, materialCost,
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
