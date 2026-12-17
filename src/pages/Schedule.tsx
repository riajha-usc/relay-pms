import { useState } from 'react'
import { useStore } from '../store'
import { useLookups, fmtDate, fmtTime } from '../lookups'
import { addDays } from '../data/random'
import { Avatar, Select, cx } from '../components/ui'
import { Icon } from '../components/icons'
import type { Appointment, ApptStatus } from '../types'

const STATUSES: ApptStatus[] = ['scheduled', 'confirmed', 'checked-in', 'completed', 'no-show', 'cancelled']
const DAY_START = 8 * 60, DAY_END = 17 * 60, PX = 1.2 // pixels per minute
const HOURS = Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }, (_, i) => DAY_START + i * 60)
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }

/** Colour by what the visit is, so the day reads at a glance. Printed procedures are the brand accent. */
function category(cdt?: string): { name: string; color: string } {
  if (!cdt) return { name: 'Other', color: 'var(--c4)' }
  if (['D2740', 'D2799', 'D9944', 'D6190'].includes(cdt)) return { name: 'Printed', color: 'var(--accent)' }
  if (cdt.startsWith('D1')) return { name: 'Hygiene', color: 'var(--c2)' }
  if (cdt.startsWith('D0')) return { name: 'Exam', color: 'var(--c1)' }
  if (cdt.startsWith('D2')) return { name: 'Restorative', color: 'var(--c6)' }
  if (cdt.startsWith('D7')) return { name: 'Surgery', color: 'var(--c5)' }
  return { name: 'Consult', color: 'var(--c4)' }
}
const LEGEND = [['Printed', 'var(--accent)'], ['Hygiene', 'var(--c2)'], ['Exam', 'var(--c1)'], ['Restorative', 'var(--c6)'], ['Surgery', 'var(--c5)'], ['Consult', 'var(--c4)']]

export default function Schedule() {
  const { state, dispatch } = useStore()
  const L = useLookups()
  const [date, setDate] = useState(state.today)
  const [loc, setLoc] = useState('all')
  const [open, setOpen] = useState<string | null>(null)
  const days = Array.from({ length: 10 }, (_, i) => addDays(state.today, i - 2)).filter((d) => ![0, 6].includes(new Date(d + 'T12:00:00').getDay()))
  const provs = state.providers.filter((p) => loc === 'all' || p.locationIds.includes(loc))
  const appts = state.appointments.filter((a) => a.date === date && (loc === 'all' || a.locationId === loc))
  const openSlots = appts.filter((a) => a.status === 'cancelled').length
  const prints = appts.filter((a) => a.printJobId && a.status !== 'cancelled').length
  const height = (DAY_END - DAY_START) * PX

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Schedule</h1>
          <p className="mt-1 text-[15px] text-label-2">{appts.length} visits · {prints} chairside prints · {openSlots} open slots the Waitlist Backfill agent is working</p>
        </div>
        <Select value={loc} onChange={setLoc}>
          <option value="all">All locations</option>
          {state.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </Select>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 overflow-x-auto">
          {days.map((d) => (
            <button key={d} onClick={() => setDate(d)} className={cx('min-h-8 shrink-0 rounded-sm px-3 text-[13px] font-medium transition-colors', d === date ? 'bg-ink text-white' : 'text-label-2 hover:bg-fill')}>
              {fmtDate(d)}{d === state.today ? ' · today' : ''}
            </button>
          ))}
        </div>
        <ul className="ml-auto flex flex-wrap gap-3 text-[12px] text-label-2">
          {LEGEND.map(([n, c]) => <li key={n} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{n}</li>)}
        </ul>
      </div>

      <div className="card overflow-x-auto rounded-md border border-separator bg-cell">
        <div className="grid" style={{ gridTemplateColumns: `3.5rem repeat(${provs.length}, minmax(13rem, 1fr))` }}>
          <div className="border-b border-separator" />
          {provs.map((p) => (
            <div key={p.id} className="flex items-center gap-2 border-b border-l border-separator px-3 py-2.5">
              <Avatar name={p.name} size={28} />
              <div className="min-w-0"><div className="truncate text-[14px] font-semibold text-label">{p.name}</div><div className="text-[12px] text-label-3">{p.specialty}</div></div>
            </div>
          ))}
          <div className="relative" style={{ height }}>
            {HOURS.map((m) => <div key={m} className="absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-label-3" style={{ top: (m - DAY_START) * PX }}>{fmtTime(`${Math.floor(m / 60)}:00`).replace(':00', '')}</div>)}
          </div>
          {provs.map((p) => (
            <div key={p.id} className="relative border-l border-separator" style={{ height }}>
              {HOURS.map((m) => <div key={m} className="absolute inset-x-0 border-t border-separator" style={{ top: (m - DAY_START) * PX, opacity: 0.6 }} />)}
              {appts.filter((a) => a.providerId === p.id).map((a) => (
                <Block key={a.id} a={a} name={L.patient.get(a.patientId)?.name ?? ''} open={open === a.id} onOpen={() => setOpen(open === a.id ? null : a.id)}
                  onStatus={(s) => { dispatch({ type: 'appt/status', id: a.id, status: s }); setOpen(null) }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Block({ a, name, open, onOpen, onStatus }: { a: Appointment; name: string; open: boolean; onOpen: () => void; onStatus: (s: ApptStatus) => void }) {
  const cat = category(a.cdt)
  const top = (toMin(a.time) - DAY_START) * PX, h = Math.max(30, a.minutes * PX)
  const cancelled = a.status === 'cancelled', done = a.status === 'completed' || a.status === 'no-show'
  return (
    <div className="absolute inset-x-1" style={{ top, height: h - 2, zIndex: open ? 20 : 1 }}>
      <button onClick={onOpen} className={cx('h-full w-full overflow-hidden rounded-[8px] border-l-[3px] px-2 py-1 text-left transition hover:brightness-95', done && 'opacity-60')}
        style={{ borderLeftColor: cat.color, background: cancelled ? 'transparent' : `color-mix(in srgb, ${cat.color} 14%, var(--bg-cell))`, outline: cancelled ? '1px dashed var(--separator)' : undefined, borderLeftStyle: cancelled ? 'dashed' : 'solid' }}>
        <div className="flex items-center justify-between gap-1 text-[11px] leading-4 text-label-2">
          <span className="tabular-nums">{fmtTime(a.time)} · {a.minutes}m</span>
          {a.printJobId && !cancelled && <Icon name="production" size={12} className="text-accent" />}
          {a.eligibility !== 'verified' && !cancelled && <span className="h-1.5 w-1.5 rounded-full" style={{ background: a.eligibility === 'unknown' ? 'var(--orange-dot)' : 'var(--red-dot)' }} title={a.eligibility} />}
        </div>
        <div className="truncate text-[13px] font-semibold leading-4 text-label">{cancelled ? 'Open slot' : name}</div>
        {h >= 44 && <div className="truncate text-[11px] leading-4 text-label-2">{a.type.replace(' (printed)', '')} · {a.status}</div>}
      </button>
      {open && (
        <div className="card absolute left-0 top-full mt-1 w-44 rounded-sm border border-separator bg-cell p-1">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => onStatus(s)} className={cx('block w-full rounded-[6px] px-2 py-1 text-left text-[13px] capitalize hover:bg-fill', s === a.status && 'font-semibold text-accent-text')}>{s}</button>
          ))}
        </div>
      )}
    </div>
  )
}
