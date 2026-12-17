# Relay: the practice management system that works the queue, built for SprintRay practices

**One line.** Every dental PMS records what happened. Relay watches the schedule, the chairside printers, the scanners and the claims, proposes the next action with its reasoning and dollar impact, and executes it the moment a human says yes.

## The problem, in the practice's words

A 12-chair group runs on a front desk of four, a billing team of three, and two Midas and Pro 2 printers that nobody schedules. Every day they lose money in the same places and nobody has time to look:

- A same-day crown is booked at 2 pm. The only Midas at that location is mid-print for another patient. The crown becomes a two-visit case and the chair sits idle for forty minutes.
- A night guard is designed and sent to print. The Night Guard resin bottle is nearly empty. The case ships to a lab at four times the material cost.
- A Foundation scan is captured, the crown is seated, and the claim goes out two weeks later without the scan attached. Delta Dental denies it (CO-16). Half of denials are never reworked.
- A patient arrives with coverage that ended last month. The claim denies 40 days later (PR-27).
- The oral surgeon's license expires in three weeks. Seventy booked cases will deny if it lapses.
- Nobody knows the real margin on a printed crown because resin usage lives in the SprintRay cloud and fees live in the PMS.

Incumbents (Dentrix, Eaglesoft, Open Dental, Curve) show some of this in reports. None of them *do* anything about it, and none of them can see the printer.

## Why now

1. **Administrative overload is the workforce crisis.** The February 2026 Edge survey found scheduling and front desk the function most at risk from staffing cuts; Veradigm's March 2026 survey of independent practice leaders found more than half rate admin workload very or extremely challenging. Software has to absorb work, not display it.
2. **Chairside production is now a scheduling problem.** Once a practice prints crowns, guards and guides in-house, the printer is a resource like a chair. No PMS models it.
3. **Payers already have agents.** athenahealth's 2026 analysis: as payers adopt agentic AI, practices that stay manual fall behind. Denials have risen 23 percent since 2016 (Change Healthcare index via MGMA).
4. **Language models can now write the appeal.** The last manual step in the denial loop, the letter, is the step a model does well, with a human reviewing.

## The product

Nine agents, one queue, one click.

| Agent | Watches | Proposes |
|---|---|---|
| Print Capacity Planner | Every printed procedure in the next 3 days | A printer reservation with realistic print and wash/cure time, or a move to a free printer, or a reschedule |
| Scan to Claim | Foundation and ScanOS captures | Attach the scan to the chart and create the CDT claim with material cost |
| Resin Inventory | Live usage from the SprintRay cloud plus queued jobs | A reorder before the case that would run dry |
| Eligibility Sentinel | Visits in the next 3 days | Re-check, collect new insurance, submit pre-authorization |
| Denial Resolver | Every 835 denial | The playbook with the highest expected recovery, with a drafted appeal |
| Credentialing Watchdog | Licenses, DEA, payer enrollments | Renewals weeks ahead, with dollars at risk |
| Waitlist Backfill | Cancellations in the next 2 days | SMS offer to the right waitlisted patient |
| No-show Guard | Tomorrow's unconfirmed visits | Confirmation request for high-risk patients |
| A/R Chaser | Claims silent for 21+ days | 276 status inquiry and follow-up |

Every proposal carries *why* and *what will happen*, and nothing executes without approval. Claude writes the appeal letters and patient messages; deterministic code decides what to flag and how much it is worth. The Production page shows printers, jobs, resin days-left and true margin per printed procedure against the lab alternative.

## How Relay connects to what SprintRay already owns

- **Chairside scheduling meets printer capacity.** Booking a D2740 same-day crown or a D9944 night guard checks NanoPrint, Pro 2 and Midas availability at that location, checks resin on hand against queued jobs, and blocks chair time that covers scan, design, print and wash/cure. Conflicts become queue items with the fix attached.
- **Scan-to-billing in one flow.** A Foundation or ScanOS capture is attached to the chart, the CDT code comes from the treatment plan, the claim is generated with the scan as supporting documentation, and the resin cost is recorded per patient.
- **Proactive inventory and margin.** Resin usage from the SprintRay cloud dashboard feeds days-left and reorder proposals, and the margin table shows fee minus resin minus chair time for every printed procedure, next to what a lab would have cost.

## Why SprintRay should back it

- **Stickiness.** Practices rarely switch PMS because migrating patient records is painful. If the PMS is where the printer lives, leaving SprintRay printers or resins means leaving the PMS too.
- **Recurring revenue on top of hardware.** A printer is sold once. Relay is per-provider SaaS (target $300 to $400 per provider per month), with add-ons for AI design hand-off, claims processing and resin auto-replenishment that ship through the same queue.
- **A data moat no standalone PMS can build.** Front-desk data (eligibility, approvals, no-shows, denials) joined to chairside data (scans, print success, resin, chair time) gives SprintRay the only dataset that can predict which cases should be printed in-house, which will deny, and what a practice actually earns per procedure. Dentrix and Open Dental cannot see the printer; SprintRay cannot see the schedule. Relay sees both.
- **Distribution is already there.** Every printer installation is a PMS sales conversation with a practice that has just chosen to produce in-house.

## Business model

Per-provider subscription plus a performance fee on recovered denials and a margin share on resin replenishment ordered through the queue. A 12-provider group paying $4,200 a month needs Relay to protect about $14,000 of annual revenue per provider to pay for itself; the demo practice shows more than that sitting in the queue on a single day, before counting lab fees avoided.

## The ask

Seed funding to take the demo to a pilot with five SprintRay practices in one state and one clearinghouse:

1. **Months 1 to 4.** Postgres, event bus, auth, SprintRay cloud adapter (printer status, job events, resin usage), clearinghouse adapter (270/271, 276/277, 837D/835). Print Capacity Planner, Resin Inventory and Eligibility Sentinel live on real data.
2. **Months 5 to 8.** Scan to Claim on real Foundation/ScanOS events, Denial Resolver with real 835s, Claude appeals under BAA, credentialing adapters (NPPES, state boards, CAQH).
3. **Months 9 to 12.** Payer pre-authorization APIs, no-show and print-failure models trained on pilot history, SOC 2 Type I, resin auto-replenishment.

Success metric for the pilot: printed-case throughput up 20 percent with no added chairs, denial rate down 30 percent, days in A/R down 10, and staff hours on eligibility and denials cut in half.

## What was deliberately not built

No charting, no CAD design, no autonomous execution, no portal UI. Each is either someone else's product (including SprintRay's own design tools), a later trust milestone, or an adapter. See [decision.md](../decision.md).

---

Sources used in this pitch: [Edge survey (BusinessWire, Feb 2026)](https://www.businesswire.com/news/home/20260225852559/en), [Veradigm State of Independent Practice 2026](https://veradigm.com/img/resource-veradigm-state-of-independent-practice-2026-wp.pdf), [athenahealth on payer agentic AI](https://www.athenahealth.com/resources/blog/what-payer-agentic-ai-means-for-practices), [MGMA on denials](https://www.mgma.com/mgma-stats/6-keys-to-addressing-denials-in-your-medical-practice-s-revenue-cycle), [AAFP on rework cost](https://www.aafp.org/pubs/fpm/issues/2015/0300/p7.html), [CMS-0057-F fact sheet](https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-and-prior-authorization-final-rule-cms-0057-f), [HFMA on predictive denial management](https://www.hfma.org/topics/revenue-cycle/article/predict-prevent-perform-the-ai-evolution-of-denials-management/).
