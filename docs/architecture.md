# Relay architecture

![Relay architecture diagram](../public/architecture.svg)

The same diagram is rendered live in the app under **How it works**.

## The loop

```mermaid
flowchart LR
  R[(Records<br/>patients · appointments<br/>claims · providers · print jobs)] -- every write --> E[[Event stream<br/>+ audit log]]
  S[SprintRay cloud<br/>printers · resin · scans] -- device events --> E
  E --> A{Agent runtime}
  A -- "proposal {title, why, action, $impact}" --> Q[Work queue]
  Q -- approve --> X[Action executor]
  X -- writes back --> R
  X -- outbound --> I[Integration adapters<br/>X12 · FHIR · SMS · payments · SprintRay]
  A -. language only .-> C[Claude<br/>appeals · messages · briefings]
  C -. draft .-> Q
```

1. **Records** are the system of record: patients, appointments, claims, providers, locations, waitlist, printers, resins, procedures with print recipes, print jobs and scans. Every write emits an immutable event. SprintRay devices emit events into the same stream: printer status, job start and failure, resin usage, scan captured.
2. **Agents** subscribe to events (or, in the demo, re-run over the whole state on every change). Each returns proposals. Agents are pure functions and never perform I/O.
3. **Queue** merges proposals, keeps the user's prior decisions, and ranks by severity then expected dollar impact.
4. **Approval** is the only path to a side effect. The executor applies the action to records and emits the outbound call through an adapter. Every approval is logged with the user, the agent and the action.
5. **Claude** is called only to produce language (appeal letters, patient messages, briefings), with PHI-minimized context, and only on a user's click. A template stands in when the model is unavailable, and the UI labels which one wrote the draft.

## Components

### Clients
- **Staff web app** (built): Today, Work queue, Schedule, Patients, Production, Revenue, Insights, Practice, How it works.
- **Patient channels** (designed): SMS and portal for confirmations, slot offers, insurance updates and payments. The agents originate the messages; the channel is an adapter.
- **Provider mobile** (designed): approvals and credential renewals.
- **Public API** (designed): FHIR R4 resources (Patient, Appointment, Coverage, Claim, Practitioner) with SMART-on-FHIR/OAuth2.

### Core platform
- **Records service**: Postgres with row-level tenant isolation and per-practice encryption keys. Schema mirrors `src/types.ts`.
- **Event stream and audit log**: append-only topic per tenant (`appointment.cancelled`, `claim.denied`, `eligibility.returned`, `license.expiring`, ...). The audit trail is a projection of the same stream, which satisfies HIPAA audit-control requirements by construction.
- **Agent runtime**: workers consuming the stream, running the same `Agent` modules that run in the browser today. Deterministic logic for money and eligibility; model calls isolated in the language layer.
- **Work queue and approvals**: a materialized view of open proposals with RBAC (billers see revenue agents, front desk sees access agents, managers see all).
- **Language layer**: Claude under a BAA, prompts built from the minimum fields the document needs, outputs stored with the approving user. No training on customer data.
- **Identity, policy, compliance**: RBAC per location and role, break-glass access with justification, retention policies, SOC 2 controls, encryption in transit and at rest.

### Integration adapters
| Adapter | Protocol | Agents that use it |
|---|---|---|
| SprintRay cloud | Printer status and job events (NanoPrint, Pro 2, Midas), resin consumption, Foundation and ScanOS scan captures | Print Capacity Planner, Resin Inventory, Scan to Claim |
| Clearinghouse / payers | X12 270/271 eligibility, 276/277 claim status, 837D claims, 835 remits | Eligibility Sentinel, A/R Chaser, Denial Resolver, Scan to Claim |
| Payer prior-auth | FHIR Da Vinci CRD / DTR / PAS (CMS-0057-F, Jan 2027) | Eligibility Sentinel |
| EHR | FHIR R4 read/write, HL7v2 SIU (scheduling) and DFT (charges) | Denial Resolver (clinical notes for appeals), Schedule sync |
| Credentialing sources | NPPES, state boards, CAQH, DEA | Credentialing Watchdog |
| Messaging and payments | SMS, email, card-on-file, e-statements | Waitlist Backfill, No-show Guard, Eligibility Sentinel |

## Data model (as built)

`Location`, `Provider` (with `Enrollment[]`), `Patient`, `Appointment` (status, eligibility, CDT code, print job, scan), `Claim` (status, CDT, material cost, denial code), `WaitlistEntry`, `Printer` (model, location, status), `Resin` (on hand, reorder point, cost per ml, 30-day usage), `Procedure` (CDT, fee, chair minutes, optional print recipe), `PrintJob` (printer, resin, start, print plus post-processing minutes, status), `Scan` (device, captured at, attached), `QueueItem`, `EventLog`. See `src/types.ts`.

## Security and compliance posture (production)
- PHI never leaves the tenant boundary except through BAA-covered adapters and the BAA-covered model endpoint.
- Prompts carry only the fields a document needs; no free-text chart dumps.
- Every agent proposal, approval, dismissal and model call is an event in the audit stream.
- Agents cannot execute without approval; autonomy per action type is a later, opt-in, per-tenant policy backed by observed hit rates.

## How the demo maps to production
| Demo | Production |
|---|---|
| In-browser reducer + localStorage | Postgres + event bus, workers |
| `runAgents(state)` on every change | Agents subscribed to event topics |
| Seeded PRNG data | Clearinghouse, EHR, credentialing adapters |
| Serverless draft endpoint with a demo key | Claude API under BAA with logging, per-tenant |
| Hash routes, single tenant | Auth, RBAC, multi-tenant routing |
