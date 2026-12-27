// Laws other than minimum pay (that is in laws.ts). Real law only, as documented in docs/LAWS_AND_DATA.md (read 27 Dec 2026 from secondary sources, not checked by a lawyer).
// Each rule version stores country, value, effective date, source URL and status.

export type Jurisdiction = 'EU' | 'DE' | 'IN'
export type RuleStatus = 'in_force' | 'notified_rules_pending' | 'eu_deadline_passed' // eu_deadline_passed: EU deadline has passed, national laws differ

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

const VERIFIED = '2026-12-27'
const EU_VERIFIED = '2026-11-28'

export const RULES: Rule[] = [
  // ---------------- EU: Pay Transparency Directive (EU) 2023/970 ----------------
  {
    id: 'EU_PTD_ART10',
    country: 'EU',
    name: 'Joint pay assessment trigger',
    law: 'Directive (EU) 2023/970 · Art. 10',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: EU_VERIFIED,
    explanation:
      'For employers with 100 or more workers: if the gender pay gap in a category of workers is at least 5%, is not justified by objective, gender-neutral criteria, and is not remedied within 6 months, the employer must run a joint pay assessment with worker representatives.',
    usedBy: ['Pay Change Check: pay-gap trigger', 'Pay-Gap Readiness'],
    versions: [{ value: 5, unit: '% gap per category', effectiveFrom: '2026-06-07', status: 'eu_deadline_passed', note: 'EU countries had until 7 Jun 2026 to pass this. Many were late when this was checked. The demo uses the EU text, not each national law. Covers employers with 100 or more workers.' }],
  },
  {
    id: 'EU_PTD_ART10_REMEDY',
    country: 'EU',
    name: 'Remedy window for unjustified gaps',
    law: 'Directive (EU) 2023/970 · Art. 10',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: EU_VERIFIED,
    explanation: 'An unjustified gap of 5% or more must be remedied within 6 months of the pay-transparency report, or a joint pay assessment is required.',
    usedBy: ['Pay-Gap Readiness'],
    versions: [{ value: 6, unit: 'months', effectiveFrom: '2026-06-07', status: 'eu_deadline_passed' }],
  },
  {
    id: 'EU_PTD_ART9_250',
    country: 'EU',
    name: 'Gap reporting: 250+ workers',
    law: 'Directive (EU) 2023/970 · Art. 9',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: EU_VERIFIED,
    explanation: 'Employers with 250 or more workers report their gender pay gap annually, first by 7 June 2027. Member states may set lower thresholds.',
    usedBy: ['Pay-Gap Readiness: reporting band'],
    versions: [{ value: 'Annually', unit: 'from 7 Jun 2027', effectiveFrom: '2027-06-07', status: 'eu_deadline_passed' }],
  },
  {
    id: 'EU_PTD_ART9_150',
    country: 'EU',
    name: 'Gap reporting: 150–249 workers',
    law: 'Directive (EU) 2023/970 · Art. 9',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: EU_VERIFIED,
    explanation: 'Employers with 150–249 workers report every 3 years, first by 7 June 2027.',
    usedBy: ['Pay-Gap Readiness: reporting band'],
    versions: [{ value: 'Every 3 years', unit: 'from 7 Jun 2027', effectiveFrom: '2027-06-07', status: 'eu_deadline_passed' }],
  },
  {
    id: 'EU_PTD_ART9_100',
    country: 'EU',
    name: 'Gap reporting: 100–149 workers',
    law: 'Directive (EU) 2023/970 · Art. 9',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: EU_VERIFIED,
    explanation: 'Employers with 100–149 workers report every 3 years, first by 7 June 2031.',
    usedBy: ['Pay-Gap Readiness: reporting band'],
    versions: [{ value: 'Every 3 years', unit: 'from 7 Jun 2031', effectiveFrom: '2031-06-07', status: 'eu_deadline_passed' }],
  },
  {
    id: 'EU_PTD_ART7',
    country: 'EU',
    name: 'Right to information',
    law: 'Directive (EU) 2023/970 · Art. 7',
    sourceUrl: 'https://www.consilium.europa.eu/en/policies/pay-transparency/',
    sourceName: 'Council of the EU',
    lastVerified: EU_VERIFIED,
    explanation: 'Workers can request their pay level and the average pay by gender for workers doing the same work or work of equal value. Applies to all employers regardless of size; some national laws are stricter.',
    usedBy: ['Pay Change Check: justification stored as evidence'],
    versions: [{ value: 'All employers', unit: '', effectiveFrom: '2026-06-07', status: 'eu_deadline_passed' }],
  },

  // ---------------- Germany ----------------
  {
    id: 'DE_MINIJOB_LIMIT',
    country: 'DE',
    name: 'Minijob earnings limit',
    law: 'SGB IV § 8 (Geringfügigkeitsgrenze)',
    sourceUrl: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Ueber-uns-und-Presse/Presse/Meldungen/2026/261209_minijob_grenze_erhoeht.html',
    sourceName: 'Deutsche Rentenversicherung',
    lastVerified: VERIFIED,
    explanation: 'A minijob may pay at most €603/month in 2026 and €633/month from 1 January 2027. The limit is tied to the minimum wage × 10 hours/week, so it moves when the minimum wage moves.',
    usedBy: ['Pay Change Check: minijob limit', 'Rule-Change Radar'],
    versions: [{ value: 603, unit: '€/month', effectiveFrom: '2026-01-01', status: 'in_force' }, { value: 633, unit: '€/month', effectiveFrom: '2027-01-01', status: 'in_force' }],
  },

  // ---------------- India ----------------
  {
    id: 'IN_WAGES_50',
    country: 'IN',
    name: 'Wages ≥ 50% of remuneration',
    law: 'Code on Wages, 2019 · Sec. 2(y)',
    sourceUrl: 'https://www.scconline.com/blog/post/2026/05/19/code-on-wages-central-rules-2026-key-highlights-india/',
    sourceName: 'SCC Online',
    lastVerified: VERIFIED,
    explanation: '"Wages" = basic + dearness allowance + retaining allowance. For statutory calculations (gratuity, overtime, notice, etc.) wages count as at least 50% of total remuneration, even if basic is lower. Whether salaries must be restructured is disputed.',
    usedBy: ['Pay Change Check: 50% wages rule'],
    versions: [{ value: 50, unit: '% of remuneration', effectiveFrom: '2025-11-21', status: 'in_force', note: 'The central rules came into force on 8 May 2026. State rules can differ.' }],
  },
  {
    id: 'IN_PF_CEILING',
    country: 'IN',
    name: 'PF wage ceiling',
    law: 'Code on Social Security, 2020 · S.O. 5109(E)',
    sourceUrl: 'https://www.scconline.com/blog/post/2026/09/19/labour-ministry-notifies-25000-wage-ceiling-under-social-security-code/',
    sourceName: 'SCC Online',
    lastVerified: VERIFIED,
    explanation: 'The employer pays 12% of wages into the pension fund, on at most this amount. The ceiling rose from ₹15,000 to ₹25,000 a month on 17 September 2026.',
    usedBy: ['Pay Change Check: PF impact'],
    versions: [{ value: 15000, unit: '₹/month', effectiveFrom: '2025-11-21', status: 'in_force' }, { value: 25000, unit: '₹/month', effectiveFrom: '2026-09-17', status: 'in_force' }],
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

/** The demo company lives on this day, so its story does not change over time. */
export const AS_OF = '2026-12-27'
