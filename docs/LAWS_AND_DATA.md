# Upstream: Real Laws & Public Data

Everything in the rule packs and the demo comes from real law or public data. Employee records are synthetic (no real PII), **calibrated to public statistics**.
Verified 28 Nov 2026 from secondary sources (law firms, government sites, news). Check the official gazette before relying on any rule.

---

## 1. Rule packs (real law)

### EU: Pay Transparency Directive (EU) 2023/970
| Rule | Detail | Upstream check |
|---|---|---|
| Art. 9: gap reporting | 250+ workers: annually from **7 Jun 2027**. 150–249: every 3 years from 2027. 100–149: from **7 Jun 2031**. Member states may set lower thresholds. | Readiness report per entity, by headcount band |
| Art. 10: joint pay assessment | Triggered when the gender pay gap in a **category of workers** is **≥ 5%**, not justified by objective, gender-neutral criteria, **and** not remedied within **6 months** | **Pay-change check:** warn if a raise or offer pushes a category's gap to ≥ 5%; require a justification |
| Art. 7: right to information | Applies to all employers regardless of size; some national laws are stricter (e.g. Poland: 30-day reply) | Every justification is stored so a request can be answered |
| Transposition | Deadline **7 Jun 2026**; only IT, SK, LT, MT fully transposed by mid-2026; DE, FR, NL, ES missed it | Rule pack marks each country's status |

### Germany
| Rule | Value | Effective | Upstream check |
|---|---|---|---|
| Statutory minimum wage | **€13.90/h** | 1 Jan 2026 | Hourly rate (salary ÷ contracted hours) below minimum → block |
| Minimum wage (next) | **€14.60/h** | **1 Jan 2027** | **Rule-change radar:** list employees who fall below on 1 Jan 2027 |
| Minijob earnings limit | **€603/month** (was €556); tied to minimum wage × 10 h/week | 1 Jan 2026 | Minijob employee paid > €603 → reclassification warning |

### Spain: Estatuto de los Trabajadores, Art. 31
| Rule | Detail | Upstream check |
|---|---|---|
| Two extra payments per year | One at Christmas; the other's date is set by the collective agreement. Amount set by the collective agreement. | New hire set up with 12 payments and no extras → error |
| Spreading extras over 12 months (prorrateo) | **Only if the collective agreement allows it**; not a unilateral company decision | Prorated setup without an agreement flag → error |

### India: Code on Wages (labour codes notified 21 Nov 2025)
| Rule | Detail | Upstream check |
|---|---|---|
| "Wages" = basic + DA + retaining allowance | For statutory calculations (gratuity, overtime, notice, etc.), wages are counted as **at least 50%** of total remuneration, even if basic pay is lower. Whether salaries must be restructured is disputed. | Salary structure with basic + DA < 50% of CTC → warning: statutory base will be recalculated upward |
| PF | 12% on a wider wage base. ₹15,000 wage ceiling: **no confirmed change**; existing EPF Act continues until notified otherwise | Show PF impact of the 50% rule; flag as "rules pending" |
| Status | Detailed implementing rules still expected in 2026 | Rule pack status: *notified, rules pending* |

---

## 2. Public datasets (real, downloadable)

| Dataset | What it gives | How Upstream uses it |
|---|---|---|
| **UK Gender Pay Gap Service**: [gender-pay-gap.service.gov.uk/viewing/download](https://gender-pay-gap.service.gov.uk/viewing/download) | Real reported gaps (mean/median, quartiles, bonus gap) for every UK employer with 250+ staff, each year since 2017–18, as CSV | Benchmark: "your gap vs your sector's real median"; calibrate the synthetic company's gap to a real sector's distribution |
| **Eurostat**: gender pay gap in unadjusted form, by country | Official EU gap per country | Calibrate the synthetic DE / ES / NL entities to real national gaps *(dataset code to confirm)* |
| **Canada Auditor General reports on Phoenix pay** (2017, 2018, Mar 2026) | Public root-cause analysis of one of the worst payroll failures: a backlog of **233,000+ transactions**, **133,000+ employees** affected; a **$4.2B** replacement estimate | Real case study for the "why upstream" story (below) |

---

## 3. Public evidence (instead of user interviews)

Desk research from published surveys and audits. It stands in for user calls, and the README says so.

| Evidence | Source |
|---|---|
| Errors are often found **late in the payroll cycle**, which makes them harder to fix | ADP Global Payroll Survey 2026 (1,800+ respondents, 20 countries) |
| ~**40%** of employers lose millions a year to preventable global payroll errors | KPMG × UKG survey (319 payroll leaders) |
| **55%** say fixing **recurring** errors is their biggest headache | HiBob survey |
| A run can complete "successfully" and still leave the organisation exposed (the **"payroll superhero"** problem) | Thomson Reuters |
| **74%** struggle to hire qualified global payroll staff | PayrollOrg via Ramco |
| Phoenix failed partly by **not managing pay together with HR processes**, and the department did not understand the **causes** of pay problems | Auditor General of Canada, 2017 & 2018 |

**The Phoenix lesson is Upstream's thesis:** pay errors start in HR inputs and decisions. Fix them where they're made.

---

## Sources
- EU PTD: [Council of the EU](https://www.consilium.europa.eu/en/policies/pay-transparency/) · [CMS](https://cms.law/en/deu/legal-updates/equal-pay-employers-have-a-clear-list-of-tasks-ahead-of-them) · [Jones Day](https://www.jonesday.com/en/insights/2025/11/eu-pay-transparency-what-employers-need-to-know) · [Simmons & Simmons](https://www.simmons-simmons.com/en/publications/cmcj3dwf800jkvboo6v1cam3d/the-pay-transparency-directive-the-countdown-is-on-) · [Baker McKenzie](https://www.bakermckenzie.com/en/insight/publications/2026/06/european-union-pay-transparency-directive-beyond-the-deadline) · [Mayer Brown](https://www.mayerbrown.com/en/insights/publications/2026/07/eu-pay-transparency-directive-practical-briefing-for-international-employers)
- Germany: [Bundesregierung: Mindestlohn €13.90](https://www.bundesregierung.de/breg-de/aktuelles/mindestlohn-steigt-2391010) · [PayrollOrg: minijobs](https://payroll.org/news-resources/news/news-detail/2026/01/01/germany-s-minimum-wage-increases-have-implications-for-mini-jobs) · [Bloomberg Law: 2026/2027 rates](https://news.bloomberglaw.com/daily-tax-report/germany-announces-cabinet-approval-to-increase-2026-2027-hourly-minimum-wage-rates)
- Spain: [Sage: pagas extraordinarias](https://www.sage.com/es-es/blog/pagas-extraordinarias-a-cuanto-ascienden-y-como-se-pueden-prorratear/) · [PayFit: paga prorrateada](https://payfit.com/es/contenido-practico/paga-prorrateada/)
- India: [WTW: labour codes in effect](https://www.wtwco.com/en-in/insights/2025/12/india-long-awaited-labor-codes-in-effect) · [KPMG India](https://kpmg.com/in/en/blogs/2025/12/implementation-of-labour-codes-what-changes-and-road-ahead.html) · [PayrollOrg: India](https://payroll.org/news-resources/news/news-detail/2025/12/17/india-s-new-labour-codes-are-in-force-payroll-teams-must-act) · [India Briefing](https://www.india-briefing.com/news/salary-structure-india-labor-code-compliance-guide-44332.html)
- Data: [UK GPG download](https://gender-pay-gap.service.gov.uk/viewing/download) · [data.gov.uk](https://data.gov.uk/dataset/gender-pay-gap)
- Phoenix: [OAG 2026](https://www.canada.ca/en/auditor-general/our-work/audit-reports/auditor-general-report-2026-modernizing-pay-system.html) · [OAG 2018](https://www.oag-bvg.gc.ca/internet/English/att__e_43045.html) · [OAG 2017](https://www2.oag-bvg.gc.ca/internet/English/att__e_42684.html) · [CP24](https://www.cp24.com/news/canada/2026/03/23/phoenix-backlog-needs-to-be-cleared-to-avoid-errors-in-new-system-ag/)
- Surveys: [ADP](https://uk.adp.com/resources/adp-articles-and-insights/articles/h/how-to-improve-payroll-data-accuracy-across-multiple-countries.aspx) · [UKG × KPMG](https://www.ukg.com/for-llms/company/newsroom/ukg-and-kpmg-nearly-40-employers-suffer-millions-dollars-preventable-losses-annually-due-global-payroll-errors) · [Thomson Reuters](https://tax.thomsonreuters.com/blog/the-payroll-superhero-problem-what-last-minute-saves-can-reveal-about-risk-and-control-gaps/) · [Ramco](https://www.ramco.com/blog/payroll/7-global-payroll-challenges-enterprise-2026)
