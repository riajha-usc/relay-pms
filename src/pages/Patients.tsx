import { useState } from 'react'
import { useStore } from '../store'
import { useLookups, fmtDate, fmtTime } from '../lookups'
import { Badge, Card, STATUS_TONE, cx, money } from '../components/ui'

export default function Patients() {
  const { state } = useStore()
  const L = useLookups()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  const list = state.patients.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) || p.memberId.toLowerCase().includes(q.toLowerCase())).slice(0, 60)
  const p = sel ? L.patient.get(sel) : undefined
  const appts = p ? state.appointments.filter((a) => a.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date)) : []
  const claims = p ? state.claims.filter((c) => c.patientId === p.id) : []
  const queue = p ? state.queue.filter((x) => x.status === 'open' && x.refs.some((r) => r.id === p.id)) : []

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Patients</h1>
          <p className="text-sm text-slate-500">{state.patients.length} active patients</p>
        </header>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or member ID" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="px-3 py-2">Name</th><th>Payer</th><th>Balance</th><th>No-show risk</th><th>Last visit</th></tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id} onClick={() => setSel(x.id)} className={cx('cursor-pointer border-t border-slate-100 hover:bg-teal-50/50', sel === x.id && 'bg-teal-50')}>
                  <td className="px-3 py-2 font-medium text-slate-800">{x.name}</td>
                  <td className="text-slate-600">{x.payer}</td>
                  <td className={x.balance ? 'text-rose-700' : 'text-slate-500'}>{money(x.balance)}</td>
                  <td><Badge tone={x.noShowRisk > 0.45 ? 'red' : x.noShowRisk > 0.2 ? 'amber' : 'green'}>{Math.round(x.noShowRisk * 100)}%</Badge></td>
                  <td className="text-slate-500">{x.lastVisit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="lg:col-span-2">
        {!p ? <Card><p className="text-sm text-slate-500">Select a patient to see their 360° view.</p></Card> : (
          <div className="space-y-4">
            <Card title={p.name}>
              <dl className="grid grid-cols-2 gap-y-1 text-sm">
                <dt className="text-slate-500">DOB</dt><dd>{p.dob}</dd>
                <dt className="text-slate-500">Phone</dt><dd>{p.phone}</dd>
                <dt className="text-slate-500">Coverage</dt><dd>{p.payer} · {p.memberId}</dd>
                <dt className="text-slate-500">Preferred site</dt><dd>{L.location.get(p.preferredLocationId)?.name}</dd>
                <dt className="text-slate-500">Balance</dt><dd className={p.balance ? 'font-medium text-rose-700' : ''}>{money(p.balance)}</dd>
              </dl>
            </Card>
            {queue.length > 0 && (
              <Card title="Relay is working on">
                <ul className="space-y-1 text-sm">{queue.map((x) => <li key={x.id}>◆ {x.title}</li>)}</ul>
              </Card>
            )}
            <Card title="Visits">
              <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
                {appts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between">
                    <span className="text-slate-700">{fmtDate(a.date)} {fmtTime(a.time)} · {a.type}</span>
                    <Badge tone={STATUS_TONE[a.status]}>{a.status}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Claims">
              <ul className="space-y-1 text-sm">
                {claims.map((c) => (
                  <li key={c.id} className="flex items-center justify-between">
                    <span className="text-slate-700">{c.dos} · CPT {c.cpt} · {money(c.amount)}</span>
                    <Badge tone={STATUS_TONE[c.status]}>{c.status}</Badge>
                  </li>
                ))}
                {claims.length === 0 && <li className="text-slate-500">No claims.</li>}
              </ul>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
