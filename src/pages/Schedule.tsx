import { useState } from 'react'
import { useStore } from '../store'
import { useLookups, fmtDate, fmtTime } from '../lookups'
import { addDays } from '../data/random'
import { Badge, STATUS_TONE, cx } from '../components/ui'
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
          <h1 className="text-2xl font-semibold text-slate-900">Schedule</h1>
          <p className="text-sm text-slate-500">{appts.length} visits · {open} open slots the Waitlist Backfill agent is working</p>
        </div>
        <select value={loc} onChange={(e) => setLoc(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm">
          <option value="all">All locations</option>
          {state.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </header>
      <div className="flex gap-1 overflow-x-auto">
        {days.map((d) => (
          <button key={d} onClick={() => setDate(d)} className={cx('shrink-0 rounded-lg px-3 py-1.5 text-sm', d === date ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200', d === state.today && 'font-semibold')}>
            {fmtDate(d)}{d === state.today ? ' · today' : ''}
          </button>
        ))}
      </div>
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${provs.length}, minmax(14rem, 1fr))` }}>
        {provs.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-3 py-2">
              <div className="text-sm font-semibold text-slate-800">{p.name}</div>
              <div className="text-xs text-slate-500">{p.specialty}</div>
            </div>
            <ul className="divide-y divide-slate-100">
              {appts.filter((a) => a.providerId === p.id).sort((a, b) => a.time.localeCompare(b.time)).map((a) => (
                <li key={a.id} className={cx('px-3 py-2', a.status === 'cancelled' && 'bg-amber-50/60')}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs tabular-nums text-slate-500">{fmtTime(a.time)} · {a.minutes}m</span>
                    <Badge tone={STATUS_TONE[a.eligibility]}>{a.eligibility}</Badge>
                  </div>
                  <div className="truncate text-sm font-medium text-slate-800">{a.status === 'cancelled' ? 'Open slot' : L.patient.get(a.patientId)?.name}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{a.type}</span>
                    <select value={a.status} onChange={(e) => dispatch({ type: 'appt/status', id: a.id, status: e.target.value as ApptStatus })}
                      className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[11px] text-slate-600">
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
