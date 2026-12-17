import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import type { Appointment, ApptStatus, Claim, QueueItem, State } from './types'
import { seed } from './data'
import { runAgents } from './agents'

type Action =
  | { type: 'queue/approve'; id: string }
  | { type: 'queue/dismiss'; id: string }
  | { type: 'queue/draft'; id: string; draft: string }
  | { type: 'appt/status'; id: string; status: ApptStatus }
  | { type: 'appt/book'; appt: Appointment }
  | { type: 'claim/status'; id: string; status: Claim['status'] }
  | { type: 'reset' }

const KEY = 'relay-pms-v3' // bumped when the seed shape changes so old saved state is discarded
let evn = 1
const log = (s: State, actor: 'user' | 'agent', text: string): State => ({
  ...s, log: [{ id: `ev-${Date.now()}-${evn++}`, at: s.today, actor, text }, ...s.log].slice(0, 200),
})

/** Approving a queue item executes its side effect on the record it references. */
function execute(s: State, q: QueueItem): State {
  let next = s
  for (const r of q.refs) {
    if (r.kind === 'appointment' && q.agent === 'Eligibility Sentinel')
      next = { ...next, appointments: next.appointments.map((a) => (a.id === r.id ? { ...a, eligibility: 'verified' } : a)) }
    if (r.kind === 'appointment' && q.agent === 'No-show Guard')
      next = { ...next, appointments: next.appointments.map((a) => (a.id === r.id ? { ...a, status: 'confirmed' } : a)) }
    if (r.kind === 'appointment' && q.agent === 'Waitlist Backfill') {
      const pid = q.refs.find((x) => x.kind === 'patient')?.id
      next = {
        ...next,
        appointments: next.appointments.map((a) => (a.id === r.id && pid ? { ...a, status: 'scheduled', patientId: pid } : a)),
        waitlist: next.waitlist.filter((w) => w.patientId !== pid),
      }
    }
    if (r.kind === 'printJob' && q.agent === 'Print Capacity Planner') {
      const alt = q.action.startsWith('Move the job to') ? next.printers.find((p) => q.action.includes(p.name)) : undefined
      next = { ...next, printJobs: next.printJobs.map((j) => (j.id === r.id ? { ...j, printerId: alt?.id ?? j.printerId } : j)) }
    }
    if (r.kind === 'scan' && q.agent === 'Scan to Claim') {
      const scan = next.scans.find((x) => x.id === r.id)
      const a = scan && next.appointments.find((x) => x.id === scan.appointmentId)
      const proc = a && next.procedures.find((x) => x.cdt === a.cdt)
      const resin = proc?.print && next.resins.find((x) => x.id === proc.print!.resinId)
      const exists = a && next.claims.some((c) => c.patientId === a.patientId && c.dos === a.date && c.cdt === a.cdt)
      next = { ...next, scans: next.scans.map((x) => (x.id === r.id ? { ...x, attached: true } : x)) }
      if (a && proc && !exists)
        next = { ...next, claims: [...next.claims, { id: `clm-${Date.now()}`, patientId: a.patientId, providerId: a.providerId, payer: next.patients.find((p) => p.id === a.patientId)!.payer, dos: a.date, cdt: proc.cdt, amount: proc.fee, materialCost: proc.print && resin ? Math.round(proc.print.ml * resin.costPerMl) : 0, paid: 0, status: 'scrubbed' }] }
    }
    if (r.kind === 'resin' && q.agent === 'Resin Inventory') {
      const bottles = Number(q.action.match(/Order (\d+)/)?.[1] ?? 1)
      next = { ...next, resins: next.resins.map((x) => (x.id === r.id ? { ...x, mlOnHand: x.mlOnHand + bottles * 1000 } : x)) }
    }
    if (r.kind === 'claim' && q.agent === 'Denial Resolver')
      next = { ...next, claims: next.claims.map((c) => (c.id === r.id ? { ...c, status: q.action.startsWith('Write off') ? 'paid' : 'appealed' } : c)) }
  }
  return log(next, 'agent', `${q.agent}: ${q.action} (${q.title})`)
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'queue/approve': {
      const q = s.queue.find((x) => x.id === a.id)
      if (!q) return s
      const next = execute(s, q)
      return { ...next, queue: next.queue.map((x) => (x.id === a.id ? { ...x, status: 'approved' } : x)) }
    }
    case 'queue/dismiss':
      return log({ ...s, queue: s.queue.map((x) => (x.id === a.id ? { ...x, status: 'dismissed' } : x)) }, 'user', `Dismissed: ${s.queue.find((x) => x.id === a.id)?.title}`)
    case 'queue/draft':
      return { ...s, queue: s.queue.map((x) => (x.id === a.id ? { ...x, draft: a.draft } : x)) }
    case 'appt/status':
      return log({ ...s, appointments: s.appointments.map((x) => (x.id === a.id ? { ...x, status: a.status } : x)) }, 'user', `Appointment ${a.id} marked ${a.status}`)
    case 'appt/book':
      return log({ ...s, appointments: [...s.appointments, a.appt] }, 'user', `Booked ${a.appt.type} on ${a.appt.date} ${a.appt.time}`)
    case 'claim/status':
      return log({ ...s, claims: s.claims.map((x) => (x.id === a.id ? { ...x, status: a.status } : x)) }, 'user', `Claim ${a.id} → ${a.status}`)
    case 'reset':
      return withQueue(seed())
  }
}

const withQueue = (s: State): State => ({ ...s, queue: runAgents(s) })

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      if (s.today === new Date().toISOString().slice(0, 10)) return withQueue(s)
    }
  } catch { /* storage unavailable: fall through to a fresh seed */ }
  return withQueue(seed())
}

const Ctx = createContext<{ state: State; dispatch: (a: Action) => void } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [raw, dispatch] = useReducer(reducer, undefined, load)
  const state = useMemo(() => withQueue(raw), [raw])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(raw)) } catch { /* ignore */ } }, [raw])
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside StoreProvider')
  return v
}
