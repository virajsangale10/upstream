# Upstream

> **Fix payroll at the source, not on payday.**

### 👉 [Open the live prototype](https://virajsangale10.github.io/upstream/)

**https://virajsangale10.github.io/upstream/**: works on phone and desktop with no install or login. On a phone you get a bottom tab bar; on a laptop you get the full desktop layout. Tap **"Show me around (1 minute)"** for a guided tour.

Upstream checks every pay change (raise, offer, new hire) **at the moment it's entered**, against real labour law. It also warns when the change widens the gender pay gap under the **EU Pay Transparency Directive**.

PM portfolio project · [PRD](PRD.md) · [Laws & data](docs/LAWS_AND_DATA.md)

---

## 1. Problem

Payroll errors are usually found days before payday, or after it. They get fixed heroically, then show up again next month. They start upstream: a manager enters a raise, a recruiter sends an offer, HR sets up a new hire. The people who make those inputs never hear that they broke payroll.

At the same time, the EU Pay Transparency Directive (2023/970) makes **every salary decision a compliance event**. If the gap in a category of workers reaches 5% and the employer can't justify it, a joint pay assessment follows (Art. 10). Nobody checks for this when the raise is decided.

Evidence (desk research, used instead of user interviews; see [docs](docs/LAWS_AND_DATA.md#3-public-evidence-instead-of-user-interviews)):
- Errors are often found **late in the cycle** (ADP Global Payroll Survey 2026)
- **55%** say **recurring** errors are their biggest headache (HiBob)
- ~**40%** of employers lose millions a year to preventable errors (KPMG × UKG)
- Canada's Phoenix pay failure: pay problems started in HR processes (Auditor General, 2017/2018)

## 2. Demo

![Upstream demo](docs/demo.gif)

Screens (v3, from the Figma section "UPSTREAM UI - V2"):
1. **To do** (home): every pay change, most urgent first, with one sentence on what is wrong.
2. **Pay change**: the problem in plain words, then the choices. Apply a fix in one click, write a reason, or send it back. Law names and maths are in rows you open.
3. **Check a pay change**: enter a raise or an offer and see the result while you type.
4. **Law changes**: who each change affects and what it costs. Create all the raises at once.
5. **Pay gaps**: the groups that still need a reason, the cost to close a gap, and a report preview.
6. **Rule book**: every rule with its value, dates and source.
7. **Welcome** and **Help**.

Every decision can be undone, and work is saved in the browser.

Demo story: Lena Fischer (Germany, level 4) is due a raise from €72,000 to €84,000 on 1 Jan 2027. It would move the pay gap from 4.6% to 6.2%. (Women are paid more on average here; Art. 10 counts a gap in either direction.) One click changes the raise to €73,900, which keeps the gap at 4.9%. Or you write a reason and approve the full amount.

## 3. How it works

```
pay change ──► rule engine (pure TS, in the browser) ──► Finding[] (structured facts)
                  │  per-employee rules @ effective date            │
                  │  Art. 10 gap: category before vs after          ▼
              rule packs (versioned, sourced)                  Narrator (templates now, LLM later)
                                                                    ▼
                                                             UI: severity · citation · fix
```

- **Rule packs** ([`app/src/rules/packs.ts`](app/src/rules/packs.ts)): each rule stores its country, value, effective date, source URL and status, with versions over time. `valueAt(rule, date)` returns the version in force on the change's **effective date**, so a raise dated 1 Jan 2027 is checked against €14.60, not €13.90.
- **Engine** ([`app/src/engine/checks.ts`](app/src/engine/checks.ts)): deterministic functions that return structured findings. The rules decide; nothing generates text here.
- **Gap maths** ([`app/src/engine/gap.ts`](app/src/engine/gap.ts)): the mean gap on gross hourly pay, `(mean M − mean F) / mean M`. A category of workers is entity × job level. Hourly pay means part-time work isn't counted as a gap. Unrecorded gender is left out of the gap and reported as coverage. Also included: the median gap and quartile shares (Art. 9 indicators).
- **Internal policy check** (labelled *internal*, not law): a raise over 25% needs a second approval. It appears in the checks list and is not scored in the evals.
- **Art. 10 trigger**: fires when the change pushes the category's |gap| to **≥ 5%** *and* widens it. A change that narrows a gap that is already over 5% gets an info note, not an alert.
- **Fixes** ([`app/src/engine/resolve.ts`](app/src/engine/resolve.ts)): turns each problem into one-click fixes. Every fix is checked again before it is offered.
- **Narrator** ([`app/src/narrator/narrator.ts`](app/src/narrator/narrator.ts)): an interface that explains findings, words the options and writes the send-back message. It never invents the evidence for a reason; a person types it. Today it uses templates; an LLM can be swapped in later behind the same interface. AI explains but never decides, and never changes pay without a human.
- **Data** ([`app/src/data/generate.ts`](app/src/data/generate.ts)): **Northwind Labs** is a synthetic company of 330 employees (DE 151, ES 103, NL 40, IN 36), seeded so every run gives the same data. For each EU entity, a grid search tunes the gender mix by level so the unadjusted gap lands near the public national figure:

  | Entity | Target (≈ Eurostat, rounded) | Generated |
  |---|---|---|
  | DE | 18% | 18.5% |
  | ES | 9% | 8.8% |
  | NL | 13% | 14.3% |

  The targets are approximate and should be confirmed against Eurostat `earn_gr_gpgr2` before citing. No real people are in the data.

No backend and no API keys. Stack: React + TypeScript + Vite + Tailwind, a static site (config for Netlify and Vercel).

## 4. Real laws used

| Jurisdiction | Rule | Value | Effective | Status | Check |
|---|---|---|---|---|---|
| EU | Directive 2023/970 Art. 10 | gap ≥ 5% per category | 7 Jun 2026 | In force (DE/ES/NL not yet transposed) | Raise/offer widens gap → justification required |
| EU | Art. 9 reporting | 250+: annual from 7 Jun 2027 · 150–249: 3-yearly from 2027 · 100–149: from 7 Jun 2031 | | In force | Readiness band per entity |
| EU | Art. 7 right to information | all employers | 7 Jun 2026 | In force | Justification stored as evidence |
| DE | Minimum wage | €13.90/h | 1 Jan 2026 | In force | Hourly < min → block |
| DE | Minimum wage | €14.60/h | 1 Jan 2027 | Upcoming | Radar + effective-date check |
| DE | Minijob limit | €603/month | 1 Jan 2026 | In force | Minijob > limit → reclassification warning |
| ES | ET Art. 31 extra payments | 2 per year | | In force | 12 payments, no extras → block |
| ES | Prorrateo | only if the collective agreement allows it | | In force | Prorated without agreement → block |
| IN | Code on Wages 50% wages rule | basic + DA + RA ≥ 50% of remuneration | 21 Nov 2025 | Notified · rules pending | < 50% → warning, statutory base recalculated |
| IN | PF ceiling | ₹15,000/month (no confirmed change) | | Notified · rules pending | PF impact shown as info |

Sources are listed in [docs/LAWS_AND_DATA.md](docs/LAWS_AND_DATA.md#sources). They were verified on 28 Nov 2026 from secondary sources. This is not legal advice.

## 5. Evals

```bash
cd app && npm run eval
```

The eval replays **330 records + 22 pay-change scenarios**. Together they contain **32 planted errors**: 20 in employee records, 10 gap-widening raises and 2 raises dated 1 Jan 2027. It also includes 10 neutral raises and boundary records that must pass: exactly €13.90/h, exactly €603/month, and exactly 50% wages.

| Rule | Upstream: caught / missed / FP | Naive baseline: caught / missed / FP |
|---|---|---|
| DE_MIN_WAGE | 7 / 0 / 0 | 5 / **2** / 0 |
| DE_MINIJOB_LIMIT | 3 / 0 / 0 | 3 / 0 / 0 |
| ES_EXTRA_PAYMENTS | 4 / 0 / 0 | 4 / 0 / 0 |
| ES_PRORRATEO | 3 / 0 / 0 | 3 / 0 / 0 |
| IN_WAGES_50 | 5 / 0 / 0 | 5 / 0 / 0 |
| EU_PTD_ART10 | 10 / 0 / 0 | 10 / 0 / **1** |
| **Recall / precision** | **100% / 100%** | 93.8% / 96.8% |

**What the baseline shows (and what I changed):**
- **Effective dates matter.** The naive checker applies today's €13.90 to a raise dated 1 Jan 2027, so it misses both trap raises. Fix: rule versions plus `valueAt(rule, effectiveDate)`.
- **Gap direction matters.** The naive checker fires on any category already at ≥ 5%, including a raise for a woman that *narrows* the gap. That false alarm is the kind that teaches managers to ignore alerts (PRD target: false positives < 10%). Fix: alert only when the change widens |gap| to ≥ 5%.

**Honest caveat:** 100% is expected here, because the rules are deterministic and the labels come from the same definitions. The eval's value is regression safety and the boundary and effective-date cases, not proof that it would work on messy real data. Next step: noisy labels and messy inputs (missing hours, annual entered as monthly).

Tests: `npm test` (Vitest) runs **56 tests** covering every rule, the one-click fixes, the gap maths, the Art. 9 bands, generator repeatability and calibration, and the eval.

## 6. What's next
- Incidents and root cause (PRD pillar 2): fingerprint repeat errors, blameless postmortem drafts, hero log
- An LLM `Narrator` and a `RootCauseClassifier` behind the existing interfaces
- A benchmark against the real UK Gender Pay Gap Service CSV by sector
- More rule packs (NL national rules, FR), national transposition of the PTD as it lands, and the 2027 minijob limit
- A legal-data feed that proposes rule-pack diffs for a human to approve

## Run it

```bash
cd app
npm install
npm run dev      # app
npm test         # unit tests
npm run eval     # recall / precision
npm run build    # production build (GitHub Pages: .github/workflows/pages.yml publishes to gh-pages · Netlify: netlify.toml)
```
