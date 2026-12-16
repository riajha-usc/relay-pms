# Relay — practice management that works the queue

A working demo and strategic pitch for a next-generation practice management system (PMS). Incumbent PMS platforms record what happened; Relay watches the record stream, proposes the next action with its reasoning and dollar impact, and executes it on one-click approval.

## Explore

- **Live demo:** see [docs/technical.md](docs/technical.md#deployment) for the published link.
- **Run locally:** `npm install && npm run dev`, then open http://localhost:5173.
- **Pitch:** [docs/pitch.md](docs/pitch.md)
- **Decisions and AI usage:** [decision.md](decision.md)
- **Architecture (diagram + design):** [docs/architecture.md](docs/architecture.md)
- **Technical documentation:** [docs/technical.md](docs/technical.md)

## What is in the demo

| Page | What it shows |
|---|---|
| Today | Visits, coverage issues, dollars protected if the queue is approved, top queue items, activity log |
| Work queue | Every agent proposal with *why*, *proposed action*, severity and impact; Approve, Dismiss, Draft with AI |
| Schedule | Per-provider day view across two locations; status changes feed the agents |
| Patients | Searchable roster with a 360° view (coverage, balance, visits, claims, open agent items) |
| Revenue | A/R KPIs, claim pipeline by stage, denials by reason with "preventable upstream" labels |
| Insights | Collections by payer, denial rate by payer, no-shows, utilization, agent impact |
| Practice | Locations, agent roster, provider credentialing with expiry windows |
| How it works | Architecture diagram, principles, what was left out |

Six agents run on every state change: Eligibility Sentinel, Denial Resolver, Credentialing Watchdog, Waitlist Backfill, No-show Guard, A/R Chaser. Claude drafts appeal letters and patient messages when the app runs at its published link; elsewhere a template stands in.

## Stack

Vite 8, React 19, TypeScript, Tailwind v4. No backend: the demo is a client-only app with deterministic seed data and localStorage persistence. The production design is in the architecture and technical docs.
