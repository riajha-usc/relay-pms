# decision.md — Relay, a next-generation practice management system

This file records every material design decision behind Relay, why it was made, what was rejected, and how AI was used both in the product and in the process of building it.

Companion documents: [README.md](README.md) (overview and links), [docs/pitch.md](docs/pitch.md) (the case for backing it), [docs/architecture.md](docs/architecture.md) (diagram and system design), [docs/technical.md](docs/technical.md) (implementation and deployment).

---

## 1. Framing decisions

### D1. The problem is operational drag, not missing features
Every incumbent PMS (athenahealth, AdvancedMD, Tebra, NextGen, eClinicalWorks, DrChrono, Elation, Practice Fusion, RXNT, SimplePractice) already offers scheduling, eligibility, claims, a portal and reports. Buyer checklists for small, mid-market and enterprise practices all ask for the same six to eight capabilities. Feature parity is table stakes and not a reason to switch.

What the market research actually shows:
- Administrative overload, not clinician shortage, is the emerging workforce crisis (Edge survey, Feb 2026; Veradigm State of Independent Practice, Mar 2026: more than half of practice leaders rate admin workload as very or extremely challenging).
- Denials are rising and most are preventable upstream (prior auth, eligibility, demographics are the top causes per MGMA). More than half of denied claims are never reworked; rework costs about $25 per claim.
- Payers are deploying agentic AI on their side of the claim. Practices that stay manual lose the arms race (athenahealth, 2026).
- Regulation is forcing machine-readable payer interfaces: CMS-0057-F requires payer prior-auth FHIR APIs by January 2027.

**Decision:** Build a PMS whose core differentiator is that it *works the queue*: it watches the record stream, proposes the next action with reasoning and dollar impact, and executes on approval. Features exist to feed that loop, not the other way round.

**Rejected:** "Better UI on the same workflows" (incremental, easily copied); "AI chat over the PMS" (a chatbot does not reduce work, it relocates it); "RCM services company with software" (does not scale, and the pitch asks for a product).

### D2. Target segment: independent multi-provider groups (3 to 50 providers)
Small enough to buy without an RFP, large enough to have a billing team whose time is measurable, and the segment most squeezed by administrative load. The architecture scales down (solo) and up (enterprise) because agents are per-event, not per-size.

**Rejected:** Enterprise health systems first (18-month sales cycle, Epic incumbency); solo practices first (too price-sensitive to fund the integration work).

### D3. Scope: PMS, explicitly not EHR
Relay owns scheduling, patient access, eligibility and authorization, claims, denials, payments, credentialing and reporting. It reads clinical context through FHIR when an agent needs it (an appeal) and writes nothing clinical. Trying to be both is how every incumbent became slow.

---

## 2. Product decisions

### D4. One work queue instead of per-module worklists
Every agent writes to the same queue with the same shape: `{title, rationale, action, severity, impact$, refs}`. A biller, a front-desk lead and a practice manager look at one list, filtered by agent or severity. This makes the product legible: the user always knows *why* the software wants something and *what it will do*.

### D5. Human-in-the-loop by default
Agents never send, submit or write off anything on their own. Approval executes the action and appends to an audit log. Trust is earned by a queue that is consistently right; autonomy is an opt-in later (per agent, per action type, after a practice has seen the agent's hit rate). This is also the safer regulatory posture for anything touching claims.

**Rejected:** Autonomous execution with an undo. Reversing a submitted 837 or a patient text is not possible.

### D6. Expected value ranks the work
Denials are sorted by `probability of overturn × amount`, not by date. Timely-filing denials (CO-29) are proposed for write-off because fighting them wastes staff time. This is the single most opinionated thing in the product and the thing billers responded to in the research.

### D7. Prevention agents run before the visit
Eligibility Sentinel, No-show Guard, Waitlist Backfill and Credentialing Watchdog all act in the days before revenue is at risk. The Revenue page labels which denial codes were preventable upstream so the practice sees the connection.

### D8. Demo data is deterministic and dated to the viewer's "today"
A seeded PRNG produces the same practice on every load, with the schedule, A/R aging and credential expiries relative to the current date, so the demo is never stale. State persists in localStorage and resets with one click.

---

## 3. Technical decisions

### D9. Demo is a client-only React app; production design is documented, not built
A working, explorable product mattered more than a half-finished backend. The agent contract (`Agent.run(state) → Proposal[]`) is identical in the browser and on a server; production replaces the in-memory store with Postgres plus an event bus and the seed with adapters. See [docs/technical.md](docs/technical.md).

**Rejected:** Next.js + Postgres + auth. It would have consumed the budget on plumbing that proves nothing about the thesis.

### D10. Agents are pure functions, deterministic for anything that touches money
Eligibility, denial playbooks, credential windows and A/R aging are plain TypeScript a compliance officer can read. They can be unit-tested, replayed against history, and explained line by line. A language model is used only where language is the deliverable.

### D11. AI adapter with a mandatory fallback
`src/ai/claude.ts` calls Claude through the artifact host's `sample` capability when running at the published link, and a deterministic template elsewhere. The product never blocks on the model, and the UI labels which one wrote the draft.

### D12. Stack: Vite, React 19, TypeScript, Tailwind v4, no state library, hash routing
Smallest stack that produces a credible product. Hash routing because the artifact host preserves plain `#names`. No chart library: six bar charts in 15 lines of JSX were enough and keep the bundle at ~83 KB gzipped.

### D13. Design system: Apple HIG semantics, applied as rules, not as a dependency
A second pass restyled the UI against Apple's Human Interface Guidelines using the rules in the open-source `apple-design-skill` (read, not installed): semantic color tokens (label, secondary label, separator, grouped and cell backgrounds, one accent) with light and dark values that follow the system appearance; a type scale with 15 px body, 13 px captions, 28 px titles; 10/14/22 px radii; no shadows or thick colored borders; a light macOS-style sidebar with the selection tinted by the accent; a segmented control for the queue's 3 states and a popup for the 7 agents; button roles where a filled button is reserved for a view's one key action, so Approve is tinted per row; status color always paired with text; 28 px minimum hit targets; reduced-motion respected; text-on-background pairs chosen for 4.5:1 in both schemes.

**Rejected:** Installing the skill as a plugin (the rules are short enough to apply directly, and the repo's scripts are not needed); a dark branded sidebar (brand color was doing two jobs, status and chrome).

### D14. Deployment target: Claude artifact host
Gives a live, shareable link with no infrastructure, and is the only host where the AI drafting runs against a real model with no API key in the page.

---

## 4. What was intentionally left out

| Left out | Why |
|---|---|
| Clinical charting, e-prescribing | EHR scope; integrate via FHIR instead |
| Real clearinghouse / payer calls | Needs enrollment and a BAA; simulated outcomes with the same data shapes |
| Auth, roles, multi-tenancy | Would block exploration; designed in the technical doc |
| Patient portal UI | The agents message patients; the portal is an adapter, not the thesis |
| Autonomous execution | Deliberate (D5) |
| Telehealth, inventory, payroll | Not where the money leaks |

---

## 5. How AI was used in the process

- **Research synthesis.** Web research on 2026 RCM trends, CMS-0057-F timelines, denial economics and staffing surveys was run and synthesized by Claude, then checked for vendor bias (most RCM trend content is marketing; MGMA, HFMA, CMS and the Veradigm/Edge surveys were weighted).
- **Build.** The entire codebase, diagram and documents were written by Claude Code in one session under a user-defined commit discipline (no co-author trailers, commits under 200 lines, 1 to 2 line messages, no push). That discipline was itself captured as a reusable skill so it applies to every future project.
- **Verification.** Claude drove the app in a browser after each milestone: every page, the draft flow and the approve flow were exercised, and two bugs found that way (an inflated denial rate from a bad denominator, and approved items vanishing from the queue) were fixed before deployment.
- **What AI was not trusted with.** Dollar-impact formulas and denial playbook odds are explicit constants in code with comments, not model outputs. Numbers in the pitch are attributed to sources.

## 6. How AI is used in the product

| Where | Model or code | Why |
|---|---|---|
| Deciding *what* to flag | Deterministic rules | Auditable, testable, no hallucinated money |
| Ranking | Expected value formula | Explainable to a biller in one sentence |
| Appeal letters, patient texts, briefings | Claude (`sample` capability) | Language is the deliverable; humans review before send |
| No-show risk | Scored feature in demo; gradient-boosted model in production | Needs real history to train; design leaves the slot |
| Payer behaviour learning (roadmap) | Model over cross-practice denial outcomes | The network effect incumbents have and new entrants need |

Guardrails: PHI-minimized prompts (only the fields the document needs), no training on customer data, every model call logged with the approving user, template fallback when the model is unavailable, and the queue UI always shows who wrote a draft.
