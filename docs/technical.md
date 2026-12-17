# Relay: technical documentation

Written after deployment. Covers what was built, how it runs, how it was deployed, and how the production system differs.

## Deployment

| Item | Value |
|---|---|
| Live demo | https://relay-pms.vercel.app |
| Host | Vercel: static build output plus one serverless function (`api/draft.ts`) |
| AI drafting | `/api/draft` calls the Claude API with `ANTHROPIC_API_KEY` from the Vercel project's environment (Secret type). The key is never in the repo or the browser. Without it the endpoint returns 503 and the app uses template drafts, labelled as such |
| Files uploaded | `src/`, `api/`, `public/`, `index.html`, `vite.config.ts`, `package.json`, `package-lock.json`, the tsconfig files and `vercel.json`. `.vercelignore` keeps docs, decision.md, README, `.claude` and local tooling out |
| Files served | The built `dist/` output (HTML, CSS, JS, `architecture.svg`) and the function |
| Bundle | 300 KB JS (93 KB gzipped), 25 KB CSS (6 KB gzipped), measured by `npm run build` |

Deploy (repeatable, after a one-time `npx vercel login`):

```bash
npx vercel --prod --yes
```

The build uses `base: './'` so asset paths are relative and the same `dist/` runs on any static host (GitHub Pages, S3) with no changes; only the AI endpoint is Vercel-specific.

Verification performed: every page, the Draft-with-AI flow and the Approve flow were exercised in a browser against the dev server and the production bundle; the live Vercel URL was opened after each deploy and the endpoint was checked with curl.

## Design system

`src/index.css` defines semantic tokens after Apple's HIG (label, label-2, label-3, separator, grouped, cell, fill, accent, accent-fill, accent-text, accent-tint, plus paired text/background colors for green, red, orange, blue, gray status) with light and dark values under `prefers-color-scheme`, exposed to Tailwind through `@theme inline`. Radii are 10/14/22 px, body text 15 px, captions 13 px, titles 28 px. `src/components/ui.tsx` encodes button roles (prominent, tinted, plain, destructive), a segmented control, and a popup select. No shadows, no brand color on chrome, 28 px minimum hit targets, reduced motion respected.

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:5173. `npm run build` type-checks (`tsc -b`) and bundles; `npm run preview` serves the built bundle; `npm run lint` runs oxlint.

## Codebase

```
src/
  main.tsx            bootstrap, wraps App in StoreProvider
  App.tsx             sidebar + hash router (#today, #queue, ...)
  types.ts            domain model
  store.tsx           reducer, approval executor, localStorage persistence
  lookups.ts          memoized id→record maps, date/time formatting
  data/
    random.ts         seeded PRNG, name/payer lists, date helpers
    people.ts         locations, providers (with credential dates), patients
    visits.ts         appointments (±3 weeks, CDT procedures), claims with material cost, waitlist
    production.ts     SprintRay printers, resins, CDT procedures with print recipes, print jobs, scans
    index.ts          seed(): assembles State for the viewer's current date
  agents/
    types.ts          Agent interface: run(state) → Proposal[]
    eligibility.ts    Eligibility Sentinel
    schedule.ts       Waitlist Backfill, No-show Guard
    revenue.ts        Denial Resolver (playbooks by denial code), A/R Chaser
    credentialing.ts  Credentialing Watchdog
    production.ts     Print Capacity Planner (printer conflicts, resin, wash/cure in the chair block)
    scanInventory.ts  Scan to Claim, Resin Inventory, committedMl() helper
    index.ts          runAgents(): merges proposals, preserves decisions, ranks
  ai/claude.ts        draft(): Claude via `sample` capability, template fallback
  components/ui.tsx   Card, Badge, Stat, Button, status→tone map
  pages/              Today, Queue, Schedule, Patients, Production, Revenue, Insights, Settings, Architecture
  components/Tour.tsx one-minute walkthrough card
api/draft.ts          Vercel serverless endpoint calling the Claude API (key server-side)
vercel.json           Vercel build config
public/architecture.svg
docs/                 pitch, architecture, this file
decision.md           design decisions and AI usage
```

### State and persistence
`StoreProvider` holds a `State` in a reducer. The queue is derived: after every action, `runAgents(state)` recomputes proposals and matches them by title to prior items so approved and dismissed decisions survive. Decided items whose trigger has cleared (an appealed claim) are retained for history. State persists to `localStorage` under `relay-pms-v1` and is discarded when the calendar date changes so the demo is always "today".

### Approval executor
`execute(state, item)` in `store.tsx` maps an approved item to its side effect by agent: verify eligibility, confirm a visit, book a waitlisted patient into a cancelled slot, move a claim to `appealed` (or `paid` for a recommended write-off), move a print job to a free printer, attach a scan and create its CDT claim with material cost, or add ordered resin to stock. Each execution appends an `EventLog` entry attributed to the agent. Dismissals are logged to the user.

### Agent contract
```ts
interface Agent { name: string; purpose: string; run(state: State): Proposal[] }
type Proposal = { agent, title, rationale, action, severity: 'high'|'medium'|'low', impact: number, refs: {kind, id}[] }
```
Agents are pure and synchronous. In production the same modules run in workers fed by the event stream; `state` becomes a bounded read model per tenant.

### AI adapter
`draft(request, onText)` builds a prompt from a fixed instruction and the minimum fields for the document kind (`appeal`, `patient-message`, `summary`), calls `claude.use('sample')` when the host provides it (streaming partial text into the queue item), and otherwise returns a template with the same fields. The UI shows "written by Claude" or "template" so the reviewer knows the source. Nothing is sent anywhere; drafts are copied by the user.

### Routing
Plain `#name` hash routes (`today`, `queue`, `schedule`, `patients`, `revenue`, `insights`, `practice`, `architecture`), the only form the artifact host preserves in links.

## Production implementation plan

| Concern | Choice |
|---|---|
| API | TypeScript (NestJS or Hono) exposing FHIR R4 resources plus internal queue endpoints; OpenAPI generated |
| Database | Postgres with row-level security keyed by tenant; per-tenant KMS data keys for PHI columns |
| Events | Append-only `events` table + outbox to a stream (NATS JetStream or Kafka); audit log is a projection |
| Agents | Workers subscribing to topics; identical modules to `src/agents`; replayable against history for backtesting |
| Model | Claude API under BAA; prompts carry only required fields; outputs and approver stored as events |
| SprintRay cloud | Adapter subscribing to printer status, job lifecycle, resin consumption and scan-captured events; writes reservations back |
| Clearinghouse | X12 270/271, 276/277, 837D, 835 via a dental clearinghouse API |
| Prior auth | FHIR Da Vinci CRD/DTR/PAS client ahead of CMS-0057-F's January 2027 payer deadline |
| EHR | FHIR R4 read (Encounter, Condition, DocumentReference for appeals), HL7v2 SIU/DFT where FHIR write is absent |
| Credentialing | NPPES and state board scrapers/APIs, CAQH ProView, DEA registration lookups |
| Messaging / payments | SMS and email provider under BAA; card-on-file via a PCI-scoped vault |
| Auth | OIDC (Auth0/Clerk class), RBAC per role and location, break-glass with justification |
| Compliance | SOC 2 Type I in year one; HIPAA risk analysis; retention and deletion policies per tenant |
| Observability | Per-agent hit rate (approved vs dismissed), recovered dollars, queue latency |

## Testing strategy
- Unit tests per agent over fixture states (what fires, what does not, ranking).
- Replay tests: run agents over historical events and compare proposals to known outcomes.
- Golden tests on prompt builders so PHI fields never widen without review.
- Browser smoke on every page and the approve/draft flows (done manually this session; to be automated with Playwright).

## Known limitations of the demo
- Single tenant, no authentication, no server.
- Payer outcomes are simulated; no network calls are made.
- No-show risk is a seeded feature, not a trained model.
- AI drafting works only at the published link; elsewhere a template is used and labelled as such.
