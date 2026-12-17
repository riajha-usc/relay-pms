import { Card } from '../components/ui'
import { AGENTS } from '../agents'

const PRINCIPLES: [string, string][] = [
  ['System of action, not system of record', 'Legacy PMS stores what happened. Relay watches the record stream and proposes the next action with its reasoning and dollar impact attached.'],
  ['Human approves, software executes', 'Agents never send, submit or write off anything on their own. Every proposal sits in one queue with Approve and Dismiss. Approval executes the action and logs it.'],
  ['Prevent denials upstream', 'Most denials start at the front desk: eligibility, auth, demographics. The highest-leverage agents run before the visit, not after the 835 comes back.'],
  ['Deterministic where it matters, AI where it helps', 'Money and eligibility logic is plain code you can audit. Claude writes the language: appeals, patient texts, briefings. The product works with the model turned off.'],
  ['Hardware is a resource, not an integration', 'A printer has a location, a model, a status and a timeline of jobs, like a chair. Procedures carry their print recipe, so scheduling a crown is a capacity question the agents can answer.'],
  ['Integration as adapters', 'SprintRay cloud, clearinghouse X12, payer FHIR prior-auth APIs (CMS-0057-F, January 2027), EHR FHIR R4 and credentialing sources are adapters behind one event bus, not bespoke projects.'],
]

export default function Architecture() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="text-[26px] font-semibold leading-8 tracking-tight text-label">How Relay works</h1>
        <p className="text-[15px] text-label-2">Architecture of the demo you are using and of the production system it is designed to become.</p>
      </header>
      <Card title="Why SprintRay should back this">
        <ul className="grid gap-3 text-[15px] sm:grid-cols-2">
          <li><b>Lock-in.</b> Practices rarely switch PMS. If the PMS is where the printer lives, leaving SprintRay printers or resins means leaving the PMS too.</li>
          <li><b>Recurring revenue.</b> A printer is sold once; Relay is per-provider SaaS with add-ons that ship through the same queue.</li>
          <li><b>Data moat.</b> Front-desk data joined to chairside data (scans, print success, resin, chair time) is a dataset no standalone PMS can build.</li>
          <li><b>Distribution.</b> Every printer installation is a PMS sales conversation with a practice that has just chosen to produce in-house.</li>
        </ul>
      </Card>
      <Card title="Architecture diagram">
        <img src="architecture.svg" alt="Relay architecture: clients, core platform with records, event stream, agent runtime, work queue, language layer, and integration adapters" className="w-full rounded-sm border border-separator" />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Design principles">
          <ul className="space-y-3 text-[15px]">
            {PRINCIPLES.map(([t, d]) => <li key={t}><div className="font-medium text-label">{t}</div><div className="text-label-2">{d}</div></li>)}
          </ul>
        </Card>
        <Card title="The loop, in this demo">
          <ol className="list-decimal space-y-2 pl-5 text-[15px] text-label">
            <li><b>Records</b> are seeded deterministically: 2 locations, 5 providers, 5 SprintRay printers, 5 resins, 120 patients, ~5 weeks of visits with CDT procedures, print jobs, scans and claims.</li>
            <li><b>Agents</b> ({AGENTS.length}) run as pure functions over the state on every change: <code className="text-[13px]">runAgents(state) → QueueItem[]</code>.</li>
            <li><b>Queue</b> ranks proposals by severity and expected dollar impact.</li>
            <li><b>Approve</b> dispatches to the store, which executes the side effect (verify eligibility, confirm visit, backfill slot, appeal claim) and appends to the audit log.</li>
            <li><b>Claude</b> drafts appeal letters and patient messages when the app runs inside a Claude artifact; elsewhere a template stands in so nothing blocks.</li>
          </ol>
          <p className="mt-3 text-[13px] text-label-2">Production swaps the in-browser store for Postgres + an event bus and the seed for clearinghouse, EHR and payer adapters. The agent contract does not change.</p>
        </Card>
      </div>
      <Card title="What was left out, on purpose">
        <ul className="list-disc space-y-1 pl-5 text-[15px] text-label">
          <li><b>Clinical charting and CAD design.</b> Relay is PMS, not EHR and not a design tool. It reads clinical context through FHIR and schedules the printed output of SprintRay's design software.</li>
          <li><b>Real payer and SprintRay cloud connectivity.</b> The demo simulates 270/271, 276/277, 837/835, printer status, resin usage and scan events. Adapters are specified in the technical doc.</li>
          <li><b>Auth, multi-tenancy, server.</b> The demo is a single-tenant browser app so it can be explored without accounts. The production design is in the docs.</li>
          <li><b>Autonomous execution.</b> Deliberately. Trust is earned by a queue that is right, not by an agent that acts alone.</li>
        </ul>
      </Card>
    </div>
  )
}
