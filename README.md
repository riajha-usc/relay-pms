# Relay: practice management that works the queue

A working demo and strategic pitch for a next-generation practice management system (PMS) built for SprintRay dental practices. Incumbent PMS platforms record what happened. Relay watches the schedule, the chairside printers, the scanners and the claims, proposes the next action with its reasoning and dollar impact, and executes it on one-click approval.

## Why SprintRay should back this

- **Lock-in.** Practices almost never switch PMS because migrating patient records is painful. If the PMS is where the printer lives, leaving SprintRay printers or resins means leaving the PMS too.
- **Recurring revenue on top of hardware.** A printer is sold once. Relay is per-provider SaaS, with add-ons (AI design hand-off, claims processing, resin auto-replenishment) that ship through the same queue.
- **A data moat no standalone PMS can build.** Front-desk data (eligibility, approvals, no-shows, denials) joined to chairside data (scans, print success, resin, chair time) is the only dataset that can predict which cases to print in-house, which claims will deny, and what a practice really earns per procedure. Dentrix and Open Dental cannot see the printer; SprintRay cannot see the schedule. Relay sees both.
- **Distribution already exists.** Every printer installation is a PMS sales conversation with a practice that has just chosen to produce in-house.

## Explore

- **Live demo:** https://relay-pms.vercel.app
- **Run locally:**

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173 and click "Try the loop in one minute" on the Today page.

## The research behind the thesis

Before writing code I compared ten incumbent PMS platforms (athenahealth, AdvancedMD, Tebra, NextGen, eClinicalWorks, DrChrono, Elation, Practice Fusion, RXNT, SimplePractice) across the buyer checklists for small, mid-market and enterprise practices, using SelectHub's "Best Practice Management Software of 2026" review as the starting point. All of them already offer scheduling, eligibility, claims, a portal and reports. Feature parity is table stakes.

What the 2026 evidence says the real problem is:

- **Administrative overload is the workforce crisis.** The February 2026 Edge survey found scheduling and front desk the function most at risk from staffing cuts. Veradigm's March 2026 survey of 360 independent practice leaders found more than half rate administrative workload very or extremely challenging.
- **Denials are rising and mostly preventable upstream.** MGMA reports the average denial rate up 23 percent since 2016, with prior authorization, eligibility and demographic errors the top causes. More than half of denied claims are never reworked; rework costs about $25 per claim.
- **Payers already run AI agents.** athenahealth's 2026 analysis: practices that stay manual fall behind as payers automate their side of the claim.
- **Payer interfaces are becoming machine-readable.** CMS-0057-F requires payer prior-authorization FHIR APIs by January 1, 2027, with 72-hour urgent and 7-day standard decision clocks.
- **In-house printing changes scheduling.** Once a practice prints crowns, guards and guides chairside, the printer is a contended resource like a chair, and resin is a cost no PMS tracks.

Sources: [Edge survey (BusinessWire)](https://www.businesswire.com/news/home/20260225852559/en), [Veradigm State of Independent Practice 2026](https://veradigm.com/img/resource-veradigm-state-of-independent-practice-2026-wp.pdf), [MGMA on denials](https://www.mgma.com/mgma-stats/6-keys-to-addressing-denials-in-your-medical-practice-s-revenue-cycle), [AAFP on rework cost](https://www.aafp.org/pubs/fpm/issues/2015/0300/p7.html), [athenahealth on payer AI](https://www.athenahealth.com/resources/blog/what-payer-agentic-ai-means-for-practices), [CMS-0057-F fact sheet](https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-and-prior-authorization-final-rule-cms-0057-f).

## The thesis

Every incumbent PMS already has scheduling, eligibility, claims, a portal and reports. Feature parity is table stakes. What the 2026 research shows instead is administrative overload (front desk and billing are the roles most at risk from staffing cuts), denials that are rising and mostly preventable before the visit, and payers deploying their own AI agents. For a practice that prints crowns, guards and guides in-house, the printer has also become a resource nobody schedules.

So Relay is a **system of action**, not a system of record. Nine agents watch the records and write to one work queue. Each item carries what was found, why it matters, what will happen and what it is worth. A person approves; the software executes and logs.

## The loop

```
Records and devices  ->  Event stream  ->  Agents  ->  Work queue  ->  Approval  ->  Executor writes back
(patients, visits,      (immutable,        (pure        (ranked by      (one click,     (and reaches payers,
 claims, printers,       audit trail)       functions)   severity x $)   logged)         printers, patients
 resin, scans)                                                                           through adapters)
```

The diagram with every component is rendered inside the app under **How It Works** (`public/architecture.svg`).

## The agents

| Agent | Watches | Proposes |
|---|---|---|
| Print Capacity Planner | Every printed procedure in the next 3 days | A printer reservation with print plus wash/cure time, a move to a free printer, or a reschedule |
| Scan to Claim | Foundation and ScanOS captures | Attach the scan to the chart and create the CDT claim with material cost |
| Resin Inventory | Usage from the SprintRay cloud plus queued jobs | A reorder before the case that would run dry |
| Eligibility Sentinel | Visits in the next 3 days | Re-check, collect new insurance, submit pre-authorization |
| Denial Resolver | Every denial | The playbook with the highest expected recovery, with a drafted appeal |
| Credentialing Watchdog | Licenses, DEA, payer enrollments | Renewals weeks ahead, with dollars at risk |
| Waitlist Backfill | Cancellations in the next 2 days | An SMS offer to the right waitlisted patient |
| No-show Guard | Tomorrow's unconfirmed visits | A confirmation request for high-risk patients |
| A/R Chaser | Claims silent for 21+ days | A claim status inquiry and follow-up |

## How it connects to what SprintRay owns

- **Chairside scheduling meets printer capacity.** A procedure carries its print recipe (resin, printer model, print minutes, wash/cure minutes, millilitres). Booking a same-day crown or a night guard checks NanoPrint, Pro 2 and Midas availability at that location, resin on hand against the week's queued jobs, and blocks chair time that covers scan, design, print and post-processing.
- **Scan to billing in one flow.** A capture is attached to the chart, mapped to the CDT code in the treatment plan, and turned into a claim with the scan as supporting documentation and the resin cost recorded per patient.
- **Proactive inventory and margin.** Resin usage drives days-left and reorder proposals. The Production page shows fee minus resin minus loaded chair time for every printed procedure, next to what a lab would have cost.

## Design decisions, and what was rejected

1. **One queue, not per-module worklists.** Front desk, billing, the lab tech and the owner look at one ranked list. Rejected: separate dashboards per role.
2. **Human approves, software executes.** Agents never send, submit, order or write off on their own. Rejected: autonomous execution with undo, because a submitted claim, a sent text or a resin order cannot be undone.
3. **Expected value ranks the work.** Denials are sorted by probability of overturn times amount; timely-filing denials are proposed for write-off. Resin risk is weighted by the revenue of the procedures that depend on it.
4. **Prevention runs before the visit.** Six of the nine agents act days before revenue is at risk.
5. **Hardware is a resource, not an integration.** A printer has a location, a model, a status and a timeline of jobs, like a chair.
6. **Deterministic where money or capacity is involved, AI where language is the deliverable.** Printer conflicts, resin arithmetic, denial playbooks and credential windows are plain TypeScript anyone can audit. Claude writes appeal letters, patient messages and briefings, with a template fallback and a label on every draft saying who wrote it.
7. **Demo is client-only; production is designed, not built.** The agent contract `run(state) -> Proposal[]` is identical in the browser and on a server. Production swaps the in-browser store for Postgres plus an event bus and the seed for clearinghouse, EHR, credentialing and SprintRay cloud adapters.
8. **Left out on purpose:** clinical charting and CAD design (someone else's product, including SprintRay's own design tools), real payer and cloud connectivity (needs enrollment and a BAA; simulated with the same data shapes), auth and multi-tenancy (would block exploration), a patient portal UI (a channel, not the thesis).

## What is in the demo

| Page | What it shows |
|---|---|
| Today | Visits, coverage issues, dollars protected if the queue is approved, top queue items, activity log |
| Work Queue | Every agent proposal with why, proposed action, severity and impact; Approve, Dismiss, Draft with AI |
| Schedule | Per-provider day view across two locations; status changes feed the agents |
| Patients | Searchable roster with a 360° view (coverage, balance, visits, claims, open agent items) |
| Production | SprintRay printers and today's jobs, resin days-left, margin per printed procedure vs lab, scans captured |
| Revenue | A/R KPIs, claim pipeline by stage, denials by reason with "preventable upstream" labels |
| Insights | Collections by payer, denial rate by payer, no-shows, utilization, agent impact |
| Practice | Locations, agent roster, provider credentialing with expiry windows |
| How It Works | Architecture diagram, principles, what was left out |

## Technical overview

- **Stack:** Vite 8, React 19, TypeScript, Tailwind v4, hash routing, no state library. Production bundle: 300 KB JS (93 KB gzipped) and 25 KB CSS (6 KB gzipped).
- **State:** a reducer holds the practice; after every change `runAgents(state)` recomputes the queue, matching prior decisions by title so approvals and dismissals survive. State persists in localStorage and resets with one click.
- **Data:** a seeded random generator produces the same practice on every load (2 locations, 5 providers, 5 printers, 5 resins, 120 patients, about 5 weeks of visits with CDT procedures, print jobs, scans and claims), dated to the viewer's current day.
- **AI adapter:** `src/ai/claude.ts` calls a server endpoint (`api/draft.ts`, key held server-side on Vercel) and falls back to a template, labelled as such. Prompts carry only the fields a document needs.
- **Design system:** semantic color tokens with light and dark values that follow the system appearance, a measured type scale, 10/14/22 px radii, no shadows, status shown as a dot plus text, a filled button reserved for a view's one key action.

## Build

```bash
npm run build
```

The output in `dist/` is a static site that runs on any host.

## License

Copyright (c) 2026 Ria Jha. All rights reserved. Shared for review and evaluation only; see LICENSE.
