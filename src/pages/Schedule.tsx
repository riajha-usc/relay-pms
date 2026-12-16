import { useState } from 'react'
import { useStore } from '../store'
import { useLookups, fmtDate, fmtTime } from '../lookups'
import { addDays } from '../data/random'
import { Dot, STATUS_TONE, cx } from '../components/ui'
import type { ApptStatus } from '../types'

const STATUSES: ApptStatus[] = ['scheduled', 'confirmed', 'checked-in', 'completed', 'no-show', 'cancelled']

export default function Schedule() {
  const { state, dispatch } = useStore()
  const L = useLookups()
  const [date, setDate] = useState(state.today)
  const [loc, setLoc] = useState('all')
  const days = Array.from({ length: 10 }, (_, i) => addDays(state.today, i - 2)).filter((d) => ![0, 6].includes(new Date(d + 'T12:00:00').getDay()))
  const provs = state.providers.filter((p) => loc === 'all' || p.locationIds.includes(loc))
  const appts = state.appointments.filter((a) => a.date === date && (loc === 'all' || a.locationId === loc))
  const open = appts.filter((a) => a.status === 'cancelled').length

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Schedule</h1>
          <p className="text-[15px] text-label-2">{appts.length} visits · {open} open slots the Waitlist Backfill agent is working</p>
        </div>
        <select value={loc} onChange={(e) => setLoc(e.target.value)} className="rounded-sm border border-separator bg-cell px-3 py-1.5 text-[15px]">
          <option value="all">All locations</option>
          {state.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </header>
      <div className="flex gap-1 overflow-x-auto">
        {days.map((d) => (
          <button key={d} onClick={() => setDate(d)} className={cx('min-h-8 shrink-0 rounded-sm px-3 text-[13px] font-medium transition-colors duration-200 ease-apple', d === date ? 'bg-accent-tint text-accent-text' : 'text-label-2 hover:bg-fill')}>
            {fmtDate(d)}{d === state.today ? ' · today' : ''}
          </button>
        ))}
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${provs.length}, minmax(14rem, 1fr))` }}>
        {provs.map((p) => (
          <div key={p.id} className="rounded-md border border-separator bg-cell">
            <div className="border-b border-separator px-3 py-2">
              <div className="text-[15px] font-semibold text-label">{p.name}</div>
              <div className="text-[13px] text-label-2">{p.specialty}</div>
            </div>
            <ul className="divide-y divide-separator">
              {appts.filter((a) => a.providerId === p.id).sort((a, b) => a.time.localeCompare(b.time)).map((a) => (
                <li key={a.id} className={cx('px-3 py-2', a.status === 'cancelled' && 'bg-[var(--orange-bg)]')}>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] tabular-nums text-label-2">{fmtTime(a.time)} · {a.minutes}m</span>
                    <Dot tone={STATUS_TONE[a.eligibility]}>{a.eligibility}</Dot>
                  </div>
                  <div className="truncate text-[15px] font-medium text-label">{a.status === 'cancelled' ? 'Open slot' : L.patient.get(a.patientId)?.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-label-2">{a.type}</span>
                    <select value={a.status} onChange={(e) => dispatch({ type: 'appt/status', id: a.id, status: e.target.value as ApptStatus })}
                      className="min-h-6 rounded-[6px] border border-separator bg-cell px-1 text-[12px] text-label-2">
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
