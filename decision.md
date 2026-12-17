# decision.md: Relay, a next-generation practice management system for SprintRay practices

This file records every material design decision behind Relay, what was rejected, what was left out, how AI was used in the process and in the product, and how the work holds up on approach, prioritization, AI leverage, and depth.

Companion documents: [README.md](README.md), [docs/pitch.md](docs/pitch.md), [docs/architecture.md](docs/architecture.md), [docs/technical.md](docs/technical.md).

---

## 0. Four questions, answered directly

### Problem-solving and approach
The brief said "next generation of PMS" with complete freedom. The ambiguity was resolved by research, not taste: ten incumbents were compared across small, mid-market and enterprise checklists, and every one already has scheduling, eligibility, claims, a portal and reports. The assumption that a better PMS means more features was rejected. What the 2026 surveys actually show is administrative overload, payer-side AI and preventable denials. So the thesis became: the next PMS is a system of action that works a queue, not a system of record that renders reports. When the brief was sharpened to SprintRay, the same thesis absorbed the hardware: a printer is a schedulable resource, a scan is the start of a claim, and resin usage is a margin signal. Three agents were added without changing the architecture.

### Prioritization and decision-making
Built: the loop (records, events, agents, queue, approval, write-back), nine agents, a Production page, AI drafting, a working demo, a diagram and four documents. Left out, on purpose: clinical charting and CAD design (someone else's product, including SprintRay's own design tools), real payer and cloud connectivity (needs enrollment and a BAA; simulated with the same data shapes), auth and multi-tenancy (would block exploration), autonomous execution (a trust milestone, not a feature), a patient portal UI (an adapter). Each cut is listed with its reason in section 4. The order of work was thesis, data, agents, queue, pages, then polish, because polish on the wrong thesis is wasted.

### AI leverage
In the process: Claude Code wrote the code, the diagram and the documents; I set the thesis, rejected the wrong directions, made the product cuts, reviewed every screen, caught the design and data problems, and redirected the work across five phases (section 5). Browser verification after each phase found and fixed four real bugs. In the product: Claude writes language (appeals, patient messages, briefings) where language is the deliverable, with a template fallback and a label saying who wrote the draft. Everything that touches money, capacity or eligibility is deterministic, auditable code. Section 6 gives the full table, including what AI was deliberately not trusted with.

### Depth and judgment
The idea was pushed past the obvious: denials are ranked by expected recovery and some are proposed for write-off; print jobs are checked against printer status, overlapping jobs and resin committed to the week's queue, with wash and cure time included in the chair block; scans create claims with material cost attached; margin is shown against the lab alternative; the queue keeps decided items after their trigger clears so history survives. The production design (Postgres, event bus, adapters, compliance posture) is specified in enough detail to be built. The honest gaps are in section 7.

---

## 1. Framing decisions

### D1. The problem is operational drag, not missing features
Every incumbent PMS already offers the same six to eight capabilities. Feature parity is table stakes. The research shows administrative overload (Edge, Feb 2026; Veradigm, Mar 2026), rising and mostly preventable denials (MGMA), payers deploying agentic AI (athenahealth, 2026) and machine-readable payer interfaces arriving (CMS-0057-F, January 2027).

**Decision:** Build a PMS whose differentiator is that it *works the queue*. Features exist to feed that loop.
**Rejected:** "Better UI on the same workflows" (easily copied); "AI chat over the PMS" (relocates work, does not remove it); "RCM services with software" (does not scale).

### D2. Target: SprintRay dental practices producing in-house (3 to 50 providers)
Small enough to buy without an RFP, large enough to have a billing team and a printer that is actually contended. Every printer installation is a PMS sales conversation.

### D3. Scope: PMS plus production, explicitly not EHR or CAD
Relay owns scheduling, patient access, eligibility, claims, denials, credentialing, reporting, and the production layer (printers, resin, jobs, scans). It reads clinical context through FHIR and reads print and scan events from the SprintRay cloud. It writes nothing clinical and designs nothing.

### D4. Hardware-aware by design, not as an integration afterthought
A printer is modelled like a chair: it has a location, a model, a status and a timeline of jobs. A procedure carries its print recipe (resin, printer model, print minutes, post-processing minutes, millilitres). Scheduling a printed procedure is therefore a capacity question the agents can answer.

---

## 2. Product decisions

### D5. One work queue instead of per-module worklists
Every agent writes the same shape: `{title, rationale, action, severity, impact$, refs}`. Front desk, billing, the lab tech and the owner look at one list, filtered by agent.

### D6. Human-in-the-loop by default
Agents never send, submit, order or write off on their own. Approval executes and logs. Autonomy per action type is a later, opt-in policy backed by observed hit rates.
**Rejected:** Autonomous execution with undo. A submitted claim, a sent text or a resin order cannot be undone.

### D7. Expected value ranks the work
Denials are sorted by probability of overturn times amount. Timely-filing denials are proposed for write-off. Resin risk is weighted by the revenue of the procedures that depend on it.

### D8. Prevention runs before the visit
Print Capacity Planner, Resin Inventory, Eligibility Sentinel, No-show Guard, Waitlist Backfill and Credentialing Watchdog all act days before revenue is at risk.

### D9. Scan to claim is one flow
A capture from Foundation or ScanOS is attached to the chart, mapped to the CDT code in the treatment plan, and turned into a claim that carries material cost. The agent exists because the missing attachment is the single most common dental denial (CO-16).

### D10. Margin is shown, not implied
The Production page computes fee minus resin minus loaded chair time for every printed procedure and shows the lab alternative. Chair cost is a stated assumption ($180 per hour) so it can be argued with.

### D11. Demo data is deterministic and dated to the viewer's today
A seeded PRNG produces the same practice on every load, relative to the current date, so the demo is never stale. State persists in localStorage and resets with one click.

---

## 3. Technical decisions

### D12. Demo is a client-only React app; production design is documented, not built
The agent contract `run(state) → Proposal[]` is identical in the browser and on a server. Production replaces the in-memory store with Postgres plus an event bus and the seed with adapters.

### D13. Agents are pure, deterministic functions for anything that touches money or capacity
Printer conflicts, resin arithmetic, denial playbooks and credential windows are plain TypeScript a compliance officer can read, unit-test and replay.

### D14. AI adapter with a mandatory fallback
`src/ai/claude.ts` calls Claude through a server-side endpoint when one is available, or falls back to a template. The product never blocks on the model and the UI labels the source.

### D15. Stack: Vite, React 19, TypeScript, Tailwind v4, hash routing, no state library
Smallest stack that yields a credible product. Production bundle: 300 KB JS (93 KB gzipped) and 25 KB CSS (6 KB gzipped).

### D16. Design system: Apple HIG semantics applied as rules
Semantic tokens with light and dark values following the system, a measured type scale, 10/14/22 px radii, no shadows, status as dot plus text, a filled button reserved for a view's one key action, a collapsible sidebar with a top-left toggle. The open-source `apple-design-skill` was read, not installed.

### D17. Deployment: Vercel, with the key server-side
The demo is deployed to a neutral domain with no sign-in. `vercel.json` and `api/draft.ts` make drafting work with an `ANTHROPIC_API_KEY` set as a secret in the project settings, never in the repo or the browser. `.vercelignore` restricts the upload to what the build needs. The same static build runs on any host; only the endpoint is host-specific.

---

## 4. What was intentionally left out

| Left out | Why |
|---|---|
| Clinical charting, perio charting, imaging viewer | EHR scope; integrate via FHIR |
| CAD design of crowns and guards | SprintRay's own design tools; Relay schedules the output |
| Real clearinghouse, payer and SprintRay cloud calls | Needs enrollment, a BAA and cloud credentials; simulated with the same data shapes |
| Auth, roles, multi-tenancy | Would block exploration; designed in the technical doc |
| Patient portal UI | The agents originate the messages; the portal is a channel |
| Autonomous execution | Deliberate (D6) |
| Inventory beyond resin | Resin is where SprintRay has live data; other consumables follow the same shape |

---

## 5. How AI was used in the process

The work ran as five phases. In each, I acted as architect and reviewer: setting direction, deciding what to cut, judging the output on screen, and sending the tool back when it was wrong. Claude Code did the research synthesis, the typing, the diagram and the drafting, under standing rules I set (no co-author trailers, commits under 200 lines, one-line messages, nothing pushed, no em dashes), which were captured as a reusable skill so they apply to every future project.

**Phase 1: thesis and research.** Input was the open brief and notes from SelectHub's "Best Practice Management Software of 2026" video (its vendor tables for small, mid-market and enterprise practices; the video itself is not in this repository). My framing question was "what does the next generation actually change?", not "what features are missing?". Claude ran web research on 2026 RCM trends, CMS-0057-F, denial economics and staffing surveys; I weighted MGMA, HFMA, CMS and the Veradigm and Edge surveys over vendor marketing. Decision: system of action, one queue, human approval (D1, D5, D6).

**Phase 2: core build.** Data model, deterministic seed, the first six agents (Eligibility Sentinel, Denial Resolver, Credentialing Watchdog, Waitlist Backfill, No-show Guard, A/R Chaser), queue execution, seven pages, Claude drafting through a pluggable adapter with a template fallback. Decision: pure, deterministic agents for anything touching money (D13); AI only for language (D14). Browser verification found two bugs that were fixed before the first deployment: an inflated denial rate (wrong denominator) and approved items vanishing from the queue.

**Phase 3: design.** I judged the first UI generic and asked for an external HIG ruleset to be applied; Claude read the ruleset rather than installing it (D16). I then reviewed screenshots, called the lists clumsy, and drove a second pass: pill badges became dot status, queue cards got a severity bar and a single action row, the sidebar got icons and a collapsible toggle, and the diagram was redrawn after I spotted overflowing labels. A third pass, again from my screenshots, added a brand accent, a time-grid scheduler, tinted stat tiles, avatars and coloured charts.

**Phase 4: the SprintRay pivot.** The brief was sharpened mid-build: hardware-aware, production-native, with a business case for SprintRay. I decided the thesis would absorb the hardware rather than be replaced by it (D4): printers, resins, print recipes, scans and CDT codes entered the model; three agents (Print Capacity Planner, Scan to Claim, Resin Inventory) and a Production page were added without changing the architecture, bringing the total to nine. Verification found two more bugs: a random pick evaluated inside a find predicate, and negative resin days-left.

**Phase 5: deployment and documentation.** I chose a neutral Vercel domain so reviewers need no sign-in, restricted exactly which files leave the machine, kept the API key out of the repo and out of the tool's view, and asked for the decision log to open with direct answers on approach, prioritization, AI leverage, and depth. Claude wrote the deployment configuration, the server-side draft endpoint and the documents; I reviewed and redirected the wording.

**What AI was not trusted with.** Dollar-impact formulas, denial odds, print recipes and chair-cost assumptions are explicit constants with comments that a reader can argue with. Numbers in the pitch are attributed to sources. No model output decides what to flag or what it is worth.

## 6. How AI is used in the product

| Where | Model or code | Why |
|---|---|---|
| Deciding what to flag (capacity, resin, eligibility, denials, credentials) | Deterministic rules | Auditable, testable, no hallucinated money or capacity |
| Ranking | Expected value formula | Explainable in one sentence |
| Appeal letters, patient texts, briefings | Claude | Language is the deliverable; humans review before send |
| No-show risk, print-failure risk | Scored feature in demo; trained models in production | Needs real history; the slot is designed |
| Which cases to print in-house vs send to lab (roadmap) | Model over joined front-desk and chairside data | The data moat only SprintRay can build |

Guardrails: PHI-minimized prompts, no training on customer data, every model call logged with the approving user, template fallback, and a visible label on every draft.

## 7. What is not done, and what it would change

Ranked by how much each would change a reader's view.

1. **No real integration.** Printer status, resin usage, scans and payer responses are simulated. The adapters are specified, but a reader cannot see live data. This is the largest gap and the first pilot milestone.
2. **No trained models.** No-show risk and print failure are seeded features, not models. The ranking logic is explicit so that swapping in a model does not change the product.
3. **No automated tests.** Agents are pure functions and were verified in the browser, but there is no test suite. Unit tests per agent are the cheapest next step.
4. **Single tenant, no auth, no server.** By design for an explorable demo; the production design is written.
5. **Accessibility was reviewed, not audited.** Contrast pairs were chosen for 4.5:1 and hit targets for 28 px, but no screen-reader pass was done.
