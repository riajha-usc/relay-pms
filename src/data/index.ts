import type { State } from '../types'
import { locations, makePatients, makeProviders } from './people'
import { makeAppointments, makeClaims, makeWaitlist } from './visits'
import { makePrintJobs, makeScans, printers, procedures, resins } from './production'

export function seed(): State {
  const today = new Date().toISOString().slice(0, 10)
  const providers = makeProviders(today)
  const patients = makePatients(today)
  const appointments = makeAppointments(today, patients, providers)
  const claims = makeClaims(today, appointments, patients)
  const waitlist = makeWaitlist(today, patients, providers)
  const printJobs = makePrintJobs(today, appointments)
  const scans = makeScans(today, appointments)
  return {
    today, locations, providers, patients, appointments, claims, waitlist,
    printers, resins, procedures, printJobs, scans,
    queue: [],
    log: [{ id: 'ev-0', at: today, actor: 'agent', text: 'Demo practice seeded: 2 locations, 5 providers, 5 SprintRay printers, 120 patients.' }],
  }
}
