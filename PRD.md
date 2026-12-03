# Upstream: PRD

> **Fix payroll at the source, not on payday.**
> Sentry for payroll: catches errors the moment an input changes, groups repeat errors into incidents with a root cause, and checks every salary change for pay-equity risk under the EU Pay Transparency Directive.

**Author:** Viraj Sangale · **Status:** v3 (easier to use; v2 replaced "PayrollGuard") · **Date:** Dec 2026

---

## 1. Why v1 wasn't good enough
v1 was a **pre-payday checker**: scan the run, flag anomalies. Every payroll vendor already does that, and the research says it is the wrong place to fix the problem:

| What the research says | Source | Implication |
|---|---|---|
| Issues are often identified **late in the cycle**, increasing the effort to correct them | ADP Global Payroll Survey 2026 (1,800+ respondents, 20 countries) | Catching errors on day 28 is too late. Move detection to the day the input changes. |
| **55%** say fixing **recurring** errors is their biggest headache | HiBob survey | The same errors repeat because no one fixes the root cause. Treat errors like software incidents. |
| ~**40%** of employers lose **millions/year** to preventable global payroll errors | KPMG × UKG Global Payroll Survey (319 leaders) | Big, budgeted pain. |
| A run can finish "successfully" and still leave the company exposed: the **"payroll superhero" problem** (last-minute saves hide control gaps) | Thomson Reuters | Heroics hide risk. Make the saves visible. |
| Several countries require **real-time payroll reporting**: no room for month-end correction | Ramco 2026 | Errors must be caught before submission, not after. |
| Germany alone has **100+ payroll-relevant law changes/year**; Spain requires 13th/14th payments | peoplemanagingpeople, Payoneer | Rule changes are an error source no one tracks per employee. |
| **74%** struggle to hire qualified global payroll people | PayrollOrg via Ramco | Small teams need the tool to do triage for them. |
| **EU Pay Transparency Directive**: deadline passed June 2026; first reports from **June 2027**; employer must **prove** a pay gap is objectively justified | KPMG, Baker McKenzie, Mayer Brown | Every raise or offer is now a compliance event. No one checks it at the moment it's made. |

**The 5x shift:** from *detect errors at the run* → *prevent errors at the input, learn from every incident, and treat each pay change as a compliance event.*

---

## 2. Problem statement
Global payroll teams find errors days before (or after) payday, fix them heroically, and see the same errors next month. Inputs come from many people (managers, HR, recruiters) and systems, and no one gets feedback on the errors they cause. Meanwhile, new pay-transparency law makes every salary decision something the employer may have to justify later.

## 3. Users
| Persona | Pain | Job to be done |
|---|---|---|
| **Priya, Global Payroll Lead** (primary): 600 people, 7 countries, 1 EOR + 3 local providers, team of 3 | Last 4 days of every cycle are firefighting; same errors every month | "Stop the bad input before it reaches my run, and show me why errors keep happening." |
| **Input owners**: HR partners, managers, recruiters | Never told when their input broke payroll | "Tell me *now* if what I entered is wrong, and how to fix it." |
| **Arjun, Finance Controller** | Signs off cash; no view of control risk | "How healthy is our payroll process, and where is the risk?" |
| **Meera, Total Rewards / HR Lead (EU entities)** | Pay Transparency reporting from 2027 | "Warn me before a raise or offer creates a gap we can't justify." |

## 4. Product pillars

### Pillar 1: Change-time checks (shift left)
Every input **event** (hire, leaver, salary change, bonus, leave, bank change, country move) is checked **when it's entered**, not at the run.
- Rules check the event against: the employee's history, the country rule pack, the pay band, the cutoff calendar.
- A failed check goes **back to the person who made the change**, with the fix, days before cutoff.
- Examples:
  - Salary entered as annual in a monthly field (×12 error)
  - Leaver date after the last payroll cutoff → will be overpaid
  - New hire in Spain set up with 12 payments instead of 14
  - Bank account changed 2 days before payday + already used by another employee → fraud hold
  - Joiner's first pay date falls after the country's legal deadline → late first pay

### Pillar 2: Incidents & root cause (stop repeat errors)
- Errors that get through become **incidents**, grouped by fingerprint (same rule × same source × same country).
- Each incident gets a **root-cause category** (late input · wrong template · rule change · vendor error · manual override), an **owner**, and a **repeat count** ("4th time in 6 months").
- One-click **blameless postmortem** draft: what happened, impact, root cause, the fix that stops it repeating.
- **Hero log:** every last-minute manual save is logged. It counts as a control gap, not a win.

### Pillar 3: Rule-change radar
- A **country rule pack** per country (thresholds, payment counts, contribution bands, deadlines), versioned with an effective date.
- When a rule changes, Upstream lists **which employees are affected in the next run** and what changes for each.
- v1: rule changes entered by hand from a changelog (fake data). Later: feed from a legal data provider.

### Pillar 4: Pay-equity guard (EU Pay Transparency)
- On every **salary change or offer** in an EU entity, check: does this widen the gender pay gap in this **job level** beyond 5% (the directive's trigger for a joint pay assessment)?
- If yes: show the gap before and after, peer comparison in the same level, and ask for an **objective justification** (performance, tenure, market) **at decision time**. It's stored as audit evidence.
- **Readiness view:** a mock pay-gap report by level and entity, and the share of gaps already justified.

### Cross-cutting: Cycle health
- **Shift-left score:** % of errors caught ≥ 5 days before cutoff.
- **Repeat-error rate**, hero saves per cycle, incidents per 100 employees, by country and input source.

### v3: easy to use, details when you want them

**Why v3.** The checks worked, but the v2 app was hard to use:

| Problem in v2 | What v3 does |
|---|---|
| No home. The list of pay changes was hidden behind a back arrow | **To do** is the home page, most urgent first |
| Approve was greyed out, and the way forward sat in a side panel | Each problem shows its options: fix it, give a reason, or send it back |
| The suggested amount was only text | One click applies the fix and runs the checks again |
| Codes everywhere (`Art. 10`, `MiLoG`, `L4`) | Plain words first. Codes and maths sit in details you open |
| Draft reasons stated facts nobody had entered | The app asks for the fact and the person types it |
| No undo, and a refresh lost the work | Undo on every decision, and work is saved in the browser |
| Pay gaps and law changes only showed numbers | Each has a next step: write a reason, or create the raises |

**Rules for every screen**
1. The answer first, then the options, then the details.
2. One main button. If it can't be used, the screen says why.
3. A "must fix" can't be approved. A "decide" needs a reason or a clear choice. "Ready" needs one click.
4. Changing the pay or the date clears earlier reasons, because they were given for other numbers.
5. Every fix is re-checked before it is offered.
6. If a group has fewer than 3 men or 3 women, hide its average pay so nobody's pay can be guessed.

**Screens:** To do · Pay change · New pay change (raise, or hire/offer) · Law changes · Pay gaps · Rule book · Welcome · Help. Layouts are in [STITCH_PROMPTS.md](STITCH_PROMPTS.md).

---

## 5. Where AI fits (and where it doesn't)
| AI does | AI never does |
|---|---|
| Classifies root cause of an incident from its evidence | Decides whether pay is right (rules do) |
| Drafts the postmortem and the message to the input owner | Changes or blocks pay without a human |
| Summarises "what changed and why" for the controller | Makes the pay-equity judgement (a human justifies) |
| Reads a rule-change note and proposes the rule-pack diff for review | Ships a rule change without approval |

v1: all AI is **stubbed behind interfaces** (`RootCauseClassifier`, `Narrator`, `RuleDiffProposer`) with templates. No API keys. The README shows the prompt design for each.

## 6. Metrics
| Type | Metric | Prototype target |
|---|---|---|
| **North star** | % of payroll errors caught **≥ 5 days before cutoff** | 30% → 80% |
| Repeat | Repeat-error rate (same fingerprint within 3 cycles) | −60% |
| Effort | Hero saves per cycle | −70% |
| Compliance | EU pay changes with a recorded justification when a gap trigger fires | 100% |
| Quality | False-positive rate of change-time checks | < 10% (input owners stop reading noisy alerts) |
| Ease of use | First-time users who settle the sample raise without help | 9 of 10, in under 2 minutes |
| Guardrail | Pay changed or blocked without a human | 0 |

## 7. MVP scope (portfolio build)
**In**
- Made-up company: 330 employees in 4 countries (DE, ES, NL, IN), with 32 planted errors.
- Checks on every raise and offer, using the law in force on the start date.
- To-do list, one-click fixes, written reasons, send back, undo, saved work.
- Law changes with the people affected and the cost. Create raises for many people at once; minijobs are decided one by one.
- Pay gaps by job group, with "write a reason" or "cost to close the gap", and a report preview.
- Rule book with sources.

**Out (later)**: incidents and root cause (pillar 2), cycle-health dashboard, bonus, leave and bank changes, real HRIS/EOR integrations, learned anomaly models, full statutory calculations, employee self-service.

## 8. Key flows
Flow 1 is in the MVP. Flows 2 to 4 show the full product and come later.

1. **Manager enters a raise** for Lena Fischer (€72,000 → €84,000). The pay gap in level 4, Germany, would go from 4.6% to 6.2% → change pay to €73,900 (gap 4.9%), write a reason, or send it back → the choice is saved.
2. **HR enters a leaver** with a date after cutoff → change-time check → message to the HR partner with a fix → fixed 9 days before cutoff → counted as shift-left.
3. **Payroll lead opens Incidents** → "Bonus double-counted, UK, 3rd time" → root cause: manual override in provider file → postmortem draft → fix: lock that field.
4. **Rule change** (Spain moves to 14 payments for new contracts) → radar lists 12 affected joiners → payroll lead approves updates before the run.

## 9. Evaluation plan
- Replay 6 months of fake events, with and without Upstream:
  - errors caught (recall), false alerts (precision), **days before cutoff** caught
  - repeat errors after postmortem fixes are applied
- Pay-equity: 10 planted gap-widening raises → all caught; 10 neutral raises → none flagged.
- README table: per rule → caught / missed / false positives → what I changed.

## 10. Risks & mitigations
| Risk | Mitigation |
|---|---|
| Alert fatigue for input owners | One message per change, with the fix inline; severity tiers; track dismiss reasons |
| Rule packs hard to maintain | Versioned with effective dates; AI proposes diffs, a human approves |
| Pay-equity data is sensitive | Role-based access; only gap %, never peers' salaries, shown to managers |
| Gender data missing or non-binary | Report on available data; mark coverage %; directive-aligned categories |

## 11. Why this is not a common idea
- Payroll tools check the **run**. Upstream checks the **input event**, and the person who caused it gets the feedback.
- It brings **SRE practice** (incidents, fingerprints, blameless postmortems) into payroll.
- It ties a **2026–27 regulation** (EU Pay Transparency) to the moment a pay decision is made, not to a once-a-year report.

## 12. Who this is for (job targets)
Deel, Remote, Multiplier, Rippling, Oyster, HiBob, Personio, Papaya Global: PM roles in payroll, compliance, workforce, and AI.
