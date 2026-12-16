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
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Practice</h1>
        <p className="text-[15px] text-label-2">Locations, providers, credentialing and the agents that watch them.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Locations">
          <ul className="space-y-2 text-[15px]">
            {state.locations.map((l) => (
              <li key={l.id} className="flex justify-between"><span className="font-medium text-label">{l.name}</span><span className="text-label-2">{l.city} · {state.providers.filter((p) => p.locationIds.includes(l.id)).length} providers</span></li>
            ))}
          </ul>
        </Card>
        <Card title="Agents">
          <ul className="space-y-2 text-[15px]">
            {AGENTS.map((a) => (
              <li key={a.name}><span className="font-medium text-label">{a.name}</span> <Badge tone="green">on</Badge><div className="text-[13px] text-label-2">{a.purpose}</div></li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Provider credentialing">
        <table className="w-full text-[15px]">
          <thead className="text-left text-[13px] text-label-3"><tr className="border-b border-separator"><th className="py-1">Provider</th><th>NPI</th><th>License</th><th>DEA</th><th>Payer enrollments</th></tr></thead>
          <tbody>
            {state.providers.map((p) => (
              <tr key={p.id} className="border-t border-separator align-top">
                <td className="py-2"><div className="font-medium text-label">{p.name}</div><div className="text-[13px] text-label-2">{p.specialty}</div></td>
                <td className="font-mono text-[13px]">{p.npi}</td>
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
