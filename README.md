# Relay: practice management that works the queue

A working demo and strategic pitch for a next-generation practice management system (PMS) built for SprintRay dental practices. Incumbent PMS platforms record what happened; Relay watches the schedule, the chairside printers, the scanners and the claims, proposes the next action with its reasoning and dollar impact, and executes it on one-click approval.

## Explore

- **Live demo:** https://claude.ai/artifact/EYuauNpxPDJiADg5KSBNm4
- **Run locally:**

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. Click "Try the loop in one minute" on the Today page.

## What is in the demo

| Page | What it shows |
|---|---|
| Today | Visits, coverage issues, dollars protected if the queue is approved, top queue items, activity log |
| Work Queue | Every agent proposal with *why*, *proposed action*, severity and impact; Approve, Dismiss, Draft with AI |
| Schedule | Per-provider day view across two locations; status changes feed the agents |
| Patients | Searchable roster with a 360° view (coverage, balance, visits, claims, open agent items) |
| Production | SprintRay printers and today's jobs, resin days-left, margin per printed procedure vs lab, scans captured |
| Revenue | A/R KPIs, claim pipeline by stage, denials by reason with "preventable upstream" labels |
| Insights | Collections by payer, denial rate by payer, no-shows, utilization, agent impact |
| Practice | Locations, agent roster, provider credentialing with expiry windows |
| How It Works | Architecture diagram, principles, what was left out |

Nine agents run on every state change: Print Capacity Planner, Scan to Claim, Resin Inventory, Eligibility Sentinel, Denial Resolver, Credentialing Watchdog, Waitlist Backfill, No-show Guard, A/R Chaser. Nothing executes until a person approves it. Claude drafts appeal letters and patient messages when the app runs at its published link; elsewhere a template stands in and is labelled as such.

## Stack

Vite 8, React 19, TypeScript, Tailwind v4. The demo is a client-only app with deterministic seed data and localStorage persistence. The production design (Postgres, event bus, SprintRay cloud and payer adapters, compliance posture) is documented alongside the pitch and the decision log in this repository.

## Build

```bash
npm run build
```

The output in `dist/` is a static site that runs on any host.
