import type { Location, Patient, Provider } from '../types'
import { FIRST, LAST, PAYERS, addDays, int, pick, rnd } from './random'

export const locations: Location[] = [
  { id: 'loc-1', name: 'Harbor Dental, Downtown', city: 'Oakland' },
  { id: 'loc-2', name: 'Harbor Dental, Lakeside', city: 'Alameda' },
]

export function makeProviders(today: string): Provider[] {
  const specs: [string, string, string[]][] = [
    ['Dr. Elena Vasquez, DDS', 'General dentistry', ['loc-1']],
    ['Dr. Samuel Osei, DMD', 'Prosthodontics', ['loc-1', 'loc-2']],
    ['Dr. Wei Chen, DDS', 'Oral surgery', ['loc-2']],
    ['Dr. Aisha Rahman, DDS', 'General dentistry', ['loc-1', 'loc-2']],
    ['Jordan Blake, RDH', 'Hygiene', ['loc-2']],
  ]
  return specs.map(([name, specialty, locationIds], i) => ({
    id: `prov-${i + 1}`,
    name,
    specialty,
    locationIds,
    npi: String(1000000000 + int(0, 899999999)),
    // one license expiring soon, one DEA (prescriber) lapsing, hygienist has no DEA relevance
    licenseExpires: i === 2 ? addDays(today, 21) : addDays(today, int(120, 700)),
    deaExpires: i === 1 ? addDays(today, 9) : addDays(today, int(200, 900)),
    enrollments: PAYERS.slice(0, 5).map((payer, j) => ({
      payer,
      status: i === 3 && j === 2 ? 'pending' : i === 1 && j === 4 ? 'expired' : 'active',
      expires: addDays(today, int(60, 720)),
    })),
  }))
}

export function makePatients(today: string, n = 120): Patient[] {
  const out: Patient[] = []
  for (let i = 0; i < n; i++) {
    const payer = pick(PAYERS)
    out.push({
      id: `pt-${i + 1}`,
      name: `${pick(FIRST)} ${pick(LAST)}`,
      dob: `${int(1940, 2015)}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`,
      phone: `(510) 555-${String(int(1000, 9999))}`,
      email: `patient${i + 1}@example.com`,
      payer,
      memberId: `${payer.slice(0, 3).toUpperCase()}${int(100000, 999999)}`,
      balance: rnd() < 0.35 ? int(20, 900) : 0,
      noShowRisk: Math.round(rnd() * rnd() * 100) / 100,
      lastVisit: addDays(today, -int(5, 400)),
      preferredLocationId: pick(locations).id,
    })
  }
  return out
}
