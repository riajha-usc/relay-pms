# Relay — the practice management system that works the queue

**One line.** Every PMS on the market records what happened. Relay watches the record stream, proposes the next action with its reasoning and dollar impact, and executes it the moment a human says yes.

## The problem, in the practice's words

A 12-provider group runs on a front desk of four and a billing team of three. Every day they lose money in the same six places and nobody has time to look:

- A patient arrives with coverage that lapsed last month. The visit happens anyway. The claim denies (PR-27) 40 days later.
- A procedure needed prior authorization. Nobody checked. CO-197, rarely overturned.
- Two cancellations open at 2 pm. Fourteen people are on the waitlist. The slots stay empty.
- A cardiologist's state license expires in three weeks. Eighty booked visits will deny if it lapses.
- Thirty denials sit in a worklist sorted by date. The biller works the oldest first, including the timely-filing denials that can never be won.
- Twenty claims went quiet at the payer three weeks ago. Nobody sent a status inquiry.

Incumbents show all of this in reports. None of them *do* anything about it.

## Why now

1. **Administrative overload is the workforce crisis.** The February 2026 Edge survey found scheduling and front desk the function most at risk from staffing cuts; Veradigm's March 2026 survey of 360 independent practice leaders found more than half rate admin workload very or extremely challenging. Software has to absorb work, not display it.
2. **Payers already have agents.** athenahealth's 2026 analysis: as payers adopt agentic AI, practices that stay manual fall behind. Denials have risen 23 percent since 2016 (Change Healthcare index via MGMA). More than half are never reworked.
3. **The payer interface is becoming machine-readable.** CMS-0057-F requires payer prior-authorization FHIR APIs (Da Vinci CRD, DTR, PAS) by January 1, 2027, with 72-hour urgent and 7-day standard decision clocks. An agent that submits auth before the visit becomes possible for every payer at once.
4. **Language models can now write the appeal.** The last manual step in the denial loop, the letter, is the step a model does well, with a human reviewing.

## The product

Six agents, one queue, one click.

| Agent | Watches | Proposes |
|---|---|---|
| Eligibility Sentinel | Visits in the next 3 days | Re-check, collect new insurance, submit prior auth |
| Denial Resolver | Every 835 denial | The playbook with the highest expected recovery, with a drafted appeal |
| Credentialing Watchdog | Licenses, DEA, payer enrollments | Renewals weeks ahead, with dollars at risk |
| Waitlist Backfill | Cancellations in the next 2 days | SMS offer to the right waitlisted patient |
| No-show Guard | Tomorrow's unconfirmed visits | Confirmation request for high-risk patients |
| A/R Chaser | Claims silent for 21+ days | 276 status inquiry and follow-up |

Every proposal carries *why* and *what will happen*, and nothing executes without approval. Claude writes the appeal letters and patient messages; deterministic code decides what to flag and how much it is worth.

## Why Relay wins

- **Legible AI.** Billers distrust black boxes. Relay's queue reads like a colleague's handoff note: what, why, how much.
- **Prevention economics.** Fixing eligibility before the visit is worth 5 to 10 times fixing a denial after. Incumbents monetize the back end; Relay removes the work.
- **Network effect that compounds.** Every approved or dismissed item is labelled training data on what works with which payer. The denial playbooks get sharper with every practice that joins, the same moat athenahealth built with 170,000 providers, built on outcomes rather than volume.
- **Integration as adapters, not projects.** Clearinghouse X12, payer FHIR, EHR FHIR and credentialing sources plug into one event bus. A new payer is a config entry, not a quarter.

## Business model

Per-provider subscription (target $350 to $450 per provider per month, in the AdvancedMD/athena band) plus an optional performance fee on recovered denials. A 12-provider group paying $5,000 a month needs Relay to protect about $17,000 of annual revenue per provider to pay for itself; the demo practice shows more than that sitting in the queue on a single day.

## The ask

Seed funding to take the demo to a pilot with five independent groups in one state and one clearinghouse:

1. **Months 1 to 4.** Postgres, event bus, auth, clearinghouse adapter (270/271, 276/277, 837/835). Eligibility Sentinel and A/R Chaser live on real data.
2. **Months 5 to 8.** Denial Resolver with real 835s, Claude appeals under BAA, credentialing adapters (NPPES, state boards, CAQH).
3. **Months 9 to 12.** Payer prior-auth FHIR adapter ahead of the January 2027 deadline, no-show model trained on pilot history, SOC 2 Type I.

Success metric for the pilot: denial rate down 30 percent and days in A/R down 10 within two quarters, with staff hours on eligibility and denials cut in half.

## What was deliberately not built

No charting, no e-prescribing, no autonomous execution, no portal UI. Each is either someone else's product, a later trust milestone, or an adapter. See [decision.md](../decision.md).

---

Sources used in this pitch: [Edge survey (BusinessWire, Feb 2026)](https://www.businesswire.com/news/home/20260225852559/en), [Veradigm State of Independent Practice 2026](https://veradigm.com/img/resource-veradigm-state-of-independent-practice-2026-wp.pdf), [athenahealth on payer agentic AI](https://www.athenahealth.com/resources/blog/what-payer-agentic-ai-means-for-practices), [MGMA on denials](https://www.mgma.com/mgma-stats/6-keys-to-addressing-denials-in-your-medical-practice-s-revenue-cycle), [AAFP on rework cost](https://www.aafp.org/pubs/fpm/issues/2015/0300/p7.html), [CMS-0057-F fact sheet](https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-and-prior-authorization-final-rule-cms-0057-f), [HFMA on predictive denial management](https://www.hfma.org/topics/revenue-cycle/article/predict-prevent-perform-the-ai-evolution-of-denials-management/), [Experian RCM and AI 2026](https://www.experian.com/blogs/healthcare/rcm-and-ai/).
