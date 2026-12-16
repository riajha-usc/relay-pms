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
          <h1 className="text-[28px] font-bold leading-[34px] tracking-tight text-label">Patients</h1>
          <p className="text-[15px] text-label-2">{state.patients.length} active patients</p>
        </header>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or member ID" className="w-full rounded-sm border border-separator bg-cell px-3 py-2 text-[15px]" />
        <div className="overflow-hidden rounded-md border border-separator bg-cell">
          <table className="w-full text-[15px]">
            <thead className="bg-grouped text-left text-[13px] font-medium text-label-2">
              <tr><th className="px-3 py-2">Name</th><th>Payer</th><th>Balance</th><th>No-show risk</th><th>Last visit</th></tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id} onClick={() => setSel(x.id)} className={cx('cursor-pointer border-t border-separator hover:bg-fill', sel === x.id && 'bg-accent-tint')}>
                  <td className="px-3 py-2 font-medium text-label">{x.name}</td>
                  <td className="text-label-2">{x.payer}</td>
                  <td className={x.balance ? 'text-[var(--red-text)]' : 'text-label-2'}>{money(x.balance)}</td>
                  <td><Badge tone={x.noShowRisk > 0.45 ? 'red' : x.noShowRisk > 0.2 ? 'amber' : 'green'}>{Math.round(x.noShowRisk * 100)}%</Badge></td>
                  <td className="text-label-2">{x.lastVisit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="lg:col-span-2">
        {!p ? <Card><p className="text-[15px] text-label-2">Select a patient to see their 360° view.</p></Card> : (
          <div className="space-y-4">
            <Card title={p.name}>
              <dl className="grid grid-cols-2 gap-y-1 text-[15px]">
                <dt className="text-label-2">DOB</dt><dd>{p.dob}</dd>
                <dt className="text-label-2">Phone</dt><dd>{p.phone}</dd>
                <dt className="text-label-2">Coverage</dt><dd>{p.payer} · {p.memberId}</dd>
                <dt className="text-label-2">Preferred site</dt><dd>{L.location.get(p.preferredLocationId)?.name}</dd>
                <dt className="text-label-2">Balance</dt><dd className={p.balance ? 'font-medium text-[var(--red-text)]' : ''}>{money(p.balance)}</dd>
              </dl>
            </Card>
            {queue.length > 0 && (
              <Card title="Relay is working on">
                <ul className="space-y-1 text-[15px]">{queue.map((x) => <li key={x.id}>◆ {x.title}</li>)}</ul>
              </Card>
            )}
            <Card title="Visits">
              <ul className="max-h-56 space-y-1 overflow-y-auto text-[15px]">
                {appts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between">
                    <span className="text-label">{fmtDate(a.date)} {fmtTime(a.time)} · {a.type}</span>
                    <Badge tone={STATUS_TONE[a.status]}>{a.status}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
            <Card title="Claims">
              <ul className="space-y-1 text-[15px]">
                {claims.map((c) => (
                  <li key={c.id} className="flex items-center justify-between">
                    <span className="text-label">{c.dos} · CPT {c.cpt} · {money(c.amount)}</span>
                    <Badge tone={STATUS_TONE[c.status]}>{c.status}</Badge>
                  </li>
                ))}
                {claims.length === 0 && <li className="text-label-2">No claims.</li>}
              </ul>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
