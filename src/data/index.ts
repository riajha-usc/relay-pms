import type { State } from '../types'
import { locations, makePatients, makeProviders } from './people'
import { makeAppointments, makeClaims, makeWaitlist } from './visits'

export function seed(): State {
  const today = new Date().toISOString().slice(0, 10)
  const providers = makeProviders(today)
  const patients = makePatients(today)
  const appointments = makeAppointments(today, patients, providers)
  const claims = makeClaims(today, appointments, patients)
  const waitlist = makeWaitlist(today, patients, providers)
  return {
    today, locations, providers, patients, appointments, claims, waitlist,
    queue: [],
    log: [{ id: 'ev-0', at: today, actor: 'agent', text: 'Demo practice seeded: 2 locations, 5 providers, 120 patients.' }],
  }
}
