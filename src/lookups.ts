import { useMemo } from 'react'
import { useStore } from './store'
import type { State } from './types'

/** Memoized id→record maps so pages can resolve references without re-scanning arrays. */
export function useLookups() {
  const { state } = useStore()
  return useMemo(() => build(state), [state])
}

export function build(s: State) {
  return {
    patient: new Map(s.patients.map((p) => [p.id, p])),
    provider: new Map(s.providers.map((p) => [p.id, p])),
    location: new Map(s.locations.map((l) => [l.id, l])),
    claim: new Map(s.claims.map((c) => [c.id, c])),
    appointment: new Map(s.appointments.map((a) => [a.id, a])),
  }
}

export const fmtDate = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

export const fmtTime = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
