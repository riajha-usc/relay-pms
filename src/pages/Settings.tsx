import { useStore } from '../store'
import { daysBetween } from '../data/random'
import { AGENTS } from '../agents'
import { Avatar, Badge, Card, Dot, STATUS_TONE } from '../components/ui'
import { Icon } from '../components/icons'

const Exp = ({ today, iso }: { today: string; iso: string }) => {
  const d = daysBetween(today, iso)
  return <Dot tone={d <= 30 ? 'red' : d <= 90 ? 'amber' : 'green'}>{iso} · {d}d</Dot>
}
const AGENT_ICON: Record<string, string> = { 'Print Capacity Planner': 'production', 'Scan to Claim': 'copy', 'Resin Inventory': 'production', 'Eligibility Sentinel': 'check', 'Denial Resolver': 'revenue', 'Credentialing Watchdog': 'practice', 'Waitlist Backfill': 'schedule', 'No-show Guard': 'patients', 'A/R Chaser': 'insights' }

export default function Settings() {
  const { state } = useStore()
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">Practice</h1>
        <p className="mt-1 text-[15px] text-label-2">Locations, providers, credentialing and the agents that watch them.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {state.locations.map((l) => {
          const provs = state.providers.filter((p) => p.locationIds.includes(l.id))
          const printers = state.printers.filter((p) => p.locationId === l.id)
          const visits = state.appointments.filter((a) => a.locationId === l.id && a.date === state.today && a.status !== 'cancelled').length
          return (
            <Card key={l.id} title={l.name} right={<span className="text-[13px] text-label-3">{l.city}</span>}>
              <div className="grid grid-cols-3 gap-3 text-center">
                {[[provs.length, 'providers'], [printers.length, 'printers'], [visits, 'visits today']].map(([v, k]) => (
                  <div key={k} className="rounded-sm bg-fill p-2"><div className="text-[22px] font-bold leading-7 tabular-nums text-label">{v}</div><div className="text-[12px] text-label-2">{k}</div></div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {provs.map((p) => <span key={p.id} className="inline-flex items-center gap-1.5 rounded-full bg-fill py-0.5 pl-0.5 pr-2.5 text-[12px] text-label"><Avatar name={p.name} size={20} />{p.name.replace(/,.*$/, '')}</span>)}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
                {printers.map((p) => <span key={p.id} className="inline-flex items-center gap-1.5 rounded-sm border border-separator px-2 py-0.5 text-label-2"><Icon name="production" size={12} className="text-accent" />{p.name}<Dot tone={p.status === 'maintenance' ? 'red' : 'green'}>{p.status}</Dot></span>)}
              </div>
            </Card>
          )
        })}
      </div>
      <Card title="Agents" right={<Badge tone="green">{AGENTS.length} on</Badge>}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AGENTS.map((a) => (
            <li key={a.name} className="flex gap-3 rounded-sm bg-fill p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent-text"><Icon name={AGENT_ICON[a.name] ?? 'sparkle'} size={16} /></span>
              <div><div className="text-[14px] font-semibold text-label">{a.name}</div><div className="text-[12px] leading-4 text-label-2">{a.purpose}</div></div>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Provider credentialing">
        <table className="w-full text-[15px]">
          <thead className="text-left text-[13px] text-label-3"><tr className="border-b border-separator"><th className="py-2">Provider</th><th>NPI</th><th>License</th><th>DEA</th><th>Payer enrollments</th></tr></thead>
          <tbody className="divide-y divide-separator">
            {state.providers.map((p) => (
              <tr key={p.id} className="align-middle">
                <td className="py-2.5"><span className="flex items-center gap-2"><Avatar name={p.name} size={28} /><span><div className="font-medium text-label">{p.name}</div><div className="text-[12px] text-label-3">{p.specialty}</div></span></span></td>
                <td className="font-mono text-[13px] text-label-2">{p.npi}</td>
                <td><Exp today={state.today} iso={p.licenseExpires} /></td>
                <td>{p.specialty === 'Hygiene' ? <span className="text-[13px] text-label-3">n/a</span> : <Exp today={state.today} iso={p.deaExpires} />}</td>
                <td><div className="flex flex-wrap gap-1">{p.enrollments.map((e) => <Badge key={e.payer} tone={STATUS_TONE[e.status]}>{e.payer}</Badge>)}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
