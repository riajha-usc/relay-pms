import { useStore } from '../store'
import { daysBetween } from '../data/random'
import { AGENTS } from '../agents'
import { Badge, Card, STATUS_TONE } from '../components/ui'

const Exp = ({ today, iso }: { today: string; iso: string }) => {
  const d = daysBetween(today, iso)
  return <Badge tone={d <= 30 ? 'red' : d <= 90 ? 'amber' : 'green'}>{iso} · {d}d</Badge>
}

export default function Settings() {
  const { state } = useStore()
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Practice</h1>
        <p className="text-sm text-slate-500">Locations, providers, credentialing and the agents that watch them.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Locations">
          <ul className="space-y-2 text-sm">
            {state.locations.map((l) => (
              <li key={l.id} className="flex justify-between"><span className="font-medium text-slate-800">{l.name}</span><span className="text-slate-500">{l.city} · {state.providers.filter((p) => p.locationIds.includes(l.id)).length} providers</span></li>
            ))}
          </ul>
        </Card>
        <Card title="Agents">
          <ul className="space-y-2 text-sm">
            {AGENTS.map((a) => (
              <li key={a.name}><span className="font-medium text-slate-800">{a.name}</span> <Badge tone="green">on</Badge><div className="text-xs text-slate-500">{a.purpose}</div></li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Provider credentialing">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-1">Provider</th><th>NPI</th><th>License</th><th>DEA</th><th>Payer enrollments</th></tr></thead>
          <tbody>
            {state.providers.map((p) => (
              <tr key={p.id} className="border-t border-slate-100 align-top">
                <td className="py-2"><div className="font-medium text-slate-800">{p.name}</div><div className="text-xs text-slate-500">{p.specialty}</div></td>
                <td className="font-mono text-xs">{p.npi}</td>
                <td><Exp today={state.today} iso={p.licenseExpires} /></td>
                <td><Exp today={state.today} iso={p.deaExpires} /></td>
                <td><div className="flex flex-wrap gap-1">{p.enrollments.map((e) => <Badge key={e.payer} tone={STATUS_TONE[e.status]}>{e.payer}</Badge>)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
