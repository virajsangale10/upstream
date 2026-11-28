// Rule packs: real law only, as documented in docs/LAWS_AND_DATA.md (verified 28 Nov 2026 from secondary sources).
// Each rule version stores country, value, effective date, source URL and status.

export type Jurisdiction = 'EU' | 'DE' | 'ES' | 'IN' | 'NL'
export type RuleStatus = 'in_force' | 'notified_rules_pending'

export interface RuleVersion {
  value: number | string
  unit: string
  effectiveFrom: string // ISO date
  status: RuleStatus
  note?: string
}

export interface Rule {
  id: string
  country: Jurisdiction
  name: string
  law: string // citation shown on findings
  sourceUrl: string
  sourceName: string
  lastVerified: string
  explanation: string
  usedBy: string[] // checks that read this rule
  versions: RuleVersion[] // ascending by effectiveFrom
}

const VERIFIED = '2026-11-28'

export const RULES: Rule[] = [
  // ---------------- EU: Pay Transparency Directive (EU) 2023/970 ----------------
  {
    id: 'EU_PTD_ART10',
    country: 'EU',
    name: 'Joint pay assessment trigger',
    law: 'Directive (EU) 2023/970 · Art. 10',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: VERIFIED,
    explanation:
      'If the gender pay gap in a category of workers is at least 5%, is not justified by objective, gender-neutral criteria, and is not remedied within 6 months, the employer must run a joint pay assessment with worker representatives.',
    usedBy: ['Pay Change Check: pay-gap trigger', 'Pay-Gap Readiness'],
    versions: [{ value: 5, unit: '% gap per category', effectiveFrom: '2026-06-07', status: 'in_force', note: 'Transposition deadline 7 Jun 2026. DE, ES, NL missed it; directive text used.' }],
  },
  {
    id: 'EU_PTD_ART10_REMEDY',
    country: 'EU',
    name: 'Remedy window for unjustified gaps',
    law: 'Directive (EU) 2023/970 · Art. 10',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: VERIFIED,
    explanation: 'An unjustified gap of 5% or more must be remedied within 6 months of the pay-transparency report, or a joint pay assessment is required.',
    usedBy: ['Pay-Gap Readiness'],
    versions: [{ value: 6, unit: 'months', effectiveFrom: '2026-06-07', status: 'in_force' }],
  },
  {
    id: 'EU_PTD_ART9_250',
    country: 'EU',
    name: 'Gap reporting: 250+ workers',
    law: 'Directive (EU) 2023/970 · Art. 9',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: VERIFIED,
    explanation: 'Employers with 250 or more workers report their gender pay gap annually, first by 7 June 2027. Member states may set lower thresholds.',
    usedBy: ['Pay-Gap Readiness: reporting band'],
    versions: [{ value: 'Annually', unit: 'from 7 Jun 2027', effectiveFrom: '2027-06-07', status: 'in_force' }],
  },
  {
    id: 'EU_PTD_ART9_150',
    country: 'EU',
    name: 'Gap reporting: 150–249 workers',
    law: 'Directive (EU) 2023/970 · Art. 9',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: VERIFIED,
    explanation: 'Employers with 150–249 workers report every 3 years, first by 7 June 2027.',
    usedBy: ['Pay-Gap Readiness: reporting band'],
    versions: [{ value: 'Every 3 years', unit: 'from 7 Jun 2027', effectiveFrom: '2027-06-07', status: 'in_force' }],
  },
  {
    id: 'EU_PTD_ART9_100',
    country: 'EU',
    name: 'Gap reporting: 100–149 workers',
    law: 'Directive (EU) 2023/970 · Art. 9',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: VERIFIED,
    explanation: 'Employers with 100–149 workers report every 3 years, first by 7 June 2031.',
    usedBy: ['Pay-Gap Readiness: reporting band'],
    versions: [{ value: 'Every 3 years', unit: 'from 7 Jun 2031', effectiveFrom: '2031-06-07', status: 'in_force' }],
  },
  {
    id: 'EU_PTD_ART7',
    country: 'EU',
    name: 'Right to information',
    law: 'Directive (EU) 2023/970 · Art. 7',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: VERIFIED,
    explanation: 'Workers can request their pay level and the average pay by gender for workers doing the same work or work of equal value. Applies to all employers regardless of size; some national laws are stricter.',
    usedBy: ['Pay Change Check: justification stored as evidence'],
    versions: [{ value: 'All employers', unit: '', effectiveFrom: '2026-06-07', status: 'in_force' }],
  },

  // ---------------- Germany ----------------
  {
    id: 'DE_MIN_WAGE',
    country: 'DE',
    name: 'Statutory minimum wage',
    law: 'Mindestlohngesetz (MiLoG) · Mindestlohnanpassungsverordnung',
    sourceUrl: 'https://www.bundesregierung.de/breg-de/aktuelles/mindestlohn-steigt-2391010',
    sourceName: 'Bundesregierung',
    lastVerified: VERIFIED,
    explanation: 'Gross hourly pay (annual pay ÷ contracted hours) must not fall below the statutory minimum wage. The rate rises to €14.60/h on 1 Jan 2027.',
    usedBy: ['Pay Change Check: minimum wage', 'Rule-Change Radar'],
    versions: [
      { value: 13.9, unit: '€/hour', effectiveFrom: '2026-01-01', status: 'in_force' },
      { value: 14.6, unit: '€/hour', effectiveFrom: '2027-01-01', status: 'in_force', note: 'Approved by cabinet; takes effect 1 Jan 2027.' },
    ],
  },
  {
    id: 'DE_MINIJOB_LIMIT',
    country: 'DE',
    name: 'Minijob earnings limit',
    law: 'SGB IV § 8 (Geringfügigkeitsgrenze)',
    sourceUrl: 'https://payroll.org/news-resources/news/news-detail/2026/01/01/germany-s-minimum-wage-increases-have-implications-for-mini-jobs',
    sourceName: 'PayrollOrg',
    lastVerified: VERIFIED,
    explanation: 'A minijob may pay at most €603/month (was €556). The limit is tied to the minimum wage × 10 hours/week, so it moves when the minimum wage moves.',
    usedBy: ['Pay Change Check: minijob limit', 'Rule-Change Radar'],
    versions: [{ value: 603, unit: '€/month', effectiveFrom: '2026-01-01', status: 'in_force', note: '2027 limit not yet in this pack.' }],
  },

  // ---------------- Spain ----------------
  {
    id: 'ES_EXTRA_PAYMENTS',
    country: 'ES',
    name: 'Two extra payments per year',
    law: 'Estatuto de los Trabajadores · Art. 31',
    sourceUrl: 'https://www.sage.com/es-es/blog/pagas-extraordinarias-a-cuanto-ascienden-y-como-se-pueden-prorratear/',
    sourceName: 'Sage (ES)',
    lastVerified: VERIFIED,
    explanation: 'Workers are entitled to two extra payments a year: one at Christmas, the other on a date set by the collective agreement. Amounts are set by the collective agreement.',
    usedBy: ['Pay Change Check: extra payments'],
    versions: [{ value: 2, unit: 'extra payments / year', effectiveFrom: '2015-11-13', status: 'in_force' }],
  },
  {
    id: 'ES_PRORRATEO',
    country: 'ES',
    name: 'Spreading extras over 12 months',
    law: 'Estatuto de los Trabajadores · Art. 31',
    sourceUrl: 'https://payfit.com/es/contenido-practico/paga-prorrateada/',
    sourceName: 'PayFit (ES)',
    lastVerified: VERIFIED,
    explanation: 'Extra payments may be spread over the 12 monthly payments (prorrateo) only if the collective agreement allows it. The company cannot decide this on its own.',
    usedBy: ['Pay Change Check: prorrateo'],
    versions: [{ value: 'Only if agreement allows', unit: '', effectiveFrom: '2015-11-13', status: 'in_force' }],
  },

  // ---------------- India ----------------
  {
    id: 'IN_WAGES_50',
    country: 'IN',
    name: 'Wages ≥ 50% of remuneration',
    law: 'Code on Wages, 2019 · Sec. 2(y)',
    sourceUrl: 'https://www.wtwco.com/en-in/insights/2025/12/india-long-awaited-labor-codes-in-effect',
    sourceName: 'WTW',
    lastVerified: VERIFIED,
    explanation: '"Wages" = basic + dearness allowance + retaining allowance. For statutory calculations (gratuity, overtime, notice, etc.) wages count as at least 50% of total remuneration, even if basic is lower. Whether salaries must be restructured is disputed.',
    usedBy: ['Pay Change Check: 50% wages rule'],
    versions: [{ value: 50, unit: '% of remuneration', effectiveFrom: '2025-11-21', status: 'notified_rules_pending' }],
  },
  {
    id: 'IN_PF_CEILING',
    country: 'IN',
    name: 'PF wage ceiling',
    law: 'EPF Act 1952 (continues until notified otherwise)',
    sourceUrl: 'https://payroll.org/news-resources/news/news-detail/2025/12/17/india-s-new-labour-codes-are-in-force-payroll-teams-must-act',
    sourceName: 'PayrollOrg',
    lastVerified: VERIFIED,
    explanation: 'PF is 12% on a wider wage base under the codes. The ₹15,000/month wage ceiling has no confirmed change; the existing EPF Act continues until notified otherwise.',
    usedBy: ['Pay Change Check: PF impact'],
    versions: [{ value: 15000, unit: '₹/month', effectiveFrom: '2025-11-21', status: 'notified_rules_pending' }],
  },
]

export const ruleById = (id: string): Rule => {
  const r = RULES.find((x) => x.id === id)
  if (!r) throw new Error(`Unknown rule ${id}`)
  return r
}

/** The version of a rule in force on a given date (latest version with effectiveFrom ≤ date). */
export function versionAt(id: string, date: string): RuleVersion | undefined {
  const vs = ruleById(id).versions.filter((v) => v.effectiveFrom <= date)
  return vs[vs.length - 1]
}

export function valueAt(id: string, date: string): number {
  const v = versionAt(id, date)
  if (!v || typeof v.value !== 'number') throw new Error(`No numeric version of ${id} on ${date}`)
  return v.value
}

/** Next version after the given date, if any (for upcoming-change warnings and the radar). */
export function nextVersion(id: string, date: string): RuleVersion | undefined {
  return ruleById(id).versions.find((v) => v.effectiveFrom > date)
}

export const AS_OF = '2026-11-28'
