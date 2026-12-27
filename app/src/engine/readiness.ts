import { EU_COUNTRIES, LEVELS, type Country, type Employee, type Justification, type Level } from '../domain/types'
import { lawFor, nextRate, rateAt } from '../rules/laws'
import { ruleById, valueAt } from '../rules/packs'
import { categoryKey, hourly, medianGap, payGap, quartileShares } from './gap'
import { ART10_MIN_HEADCOUNT, checkInWages50 } from './checks'

// ---------- Art. 9 reporting band ----------
export interface Band {
  ruleId: string | null
  label: string
  firstReport: string | null
}

export function reportingBand(headcount: number): Band {
  const band = (id: string) => {
    const r = ruleById(id)
    return { ruleId: id, label: `${r.versions[0].value} ${r.versions[0].unit}`, firstReport: r.versions[0].effectiveFrom }
  }
  if (headcount >= 250) return band('EU_PTD_ART9_250')
  if (headcount >= 150) return band('EU_PTD_ART9_150')
  if (headcount >= 100) return band('EU_PTD_ART9_100')
  return { ruleId: null, label: 'Below reporting threshold (Art. 7 still applies)', firstReport: null }
}

// ---------- Readiness per entity ----------
export interface CategoryCell {
  key: string
  level: Level
  gapPct: number | null
  n: number
  overThreshold: boolean
  justified: boolean
}

export interface EntityReadiness {
  country: Country
  headcount: number
  band: Band
  overallGap: number | null
  medianGap: number | null
  coveragePct: number
  cells: CategoryCell[]
  over: number
  justified: number
  score: number // mean of gender-data coverage and % of ≥5% gaps justified
  quartiles: ReturnType<typeof quartileShares>
}

export function entityReadiness(country: Country, emps: Employee[], justs: Justification[], date: string): EntityReadiness {
  const pop = emps.filter((e) => e.country === country)
  const threshold = valueAt('EU_PTD_ART10', date)
  const justifiedKeys = new Set(justs.map((j) => j.categoryKey))
  const cells = LEVELS.map((level) => {
    const cat = pop.filter((e) => e.level === level)
    const g = payGap(cat).gapPct
    const key = `${country}:${level}`
    const over = pop.length >= ART10_MIN_HEADCOUNT && g !== null && Math.abs(g) >= threshold
    return { key, level, gapPct: g, n: cat.length, overThreshold: over, justified: over && justifiedKeys.has(key) }
  })
  const over = cells.filter((c) => c.overThreshold).length
  const justified = cells.filter((c) => c.justified).length
  const coveragePct = pop.length ? (pop.filter((e) => e.gender !== 'X').length / pop.length) * 100 : 0
  const justifiedPct = over ? (justified / over) * 100 : 100
  return {
    country,
    headcount: pop.length,
    band: reportingBand(pop.length),
    overallGap: payGap(pop).gapPct,
    medianGap: medianGap(pop),
    coveragePct,
    cells,
    over,
    justified,
    score: Math.round((coveragePct + justifiedPct) / 2),
    quartiles: quartileShares(pop),
  }
}

export const allReadiness = (emps: Employee[], justs: Justification[], date: string) =>
  EU_COUNTRIES.map((c) => entityReadiness(c, emps, justs, date))

// ---------- Rule-change radar ----------
export interface WageImpact {
  employee: Employee
  hourly: number
  required: number
  annualCost: number
  requiredAnnualPay: number
  exceedsMinijob: boolean
  requiredMonthly: number
}

/** Employees who fall below the next DE minimum wage version, and what it costs to fix. */
export function deMinWageImpact(emps: Employee[], date: string) {
  const law = lawFor('DE')!
  const next = nextRate(law, date)
  if (!next) return null
  const req = next.rate
  const limit = valueAt('DE_MINIJOB_LIMIT', next.from) // the limit that applies when the new wage does
  const rows: WageImpact[] = emps
    .filter((e) => e.country === 'DE' && hourly(e) < req)
    .map((e) => {
      const requiredAnnualPay = Math.ceil(req * e.weeklyHours * 52)
      const requiredMonthly = requiredAnnualPay / 12
      return {
        employee: e,
        hourly: hourly(e),
        required: req,
        annualCost: requiredAnnualPay - e.annualPay,
        requiredAnnualPay,
        exceedsMinijob: e.contract === 'minijob' && requiredMonthly > limit,
        requiredMonthly,
      }
    })
    .sort((a, b) => a.hourly - b.hourly)
  return {
    effectiveFrom: next.from,
    from: rateAt(law, date)!.rate,
    to: req,
    rows,
    totalCost: rows.reduce((s, r) => s + r.annualCost, 0),
    minijobsOver: rows.filter((r) => r.exceedsMinijob).length,
    limit,
  }
}

/** India: employees whose statutory wage base is recalculated by the 50% rule (rules pending). */
export function inWagesImpact(emps: Employee[], date: string) {
  return emps
    .filter((e) => e.country === 'IN')
    .map((e) => ({ employee: e, finding: checkInWages50(e, date)[0] }))
    .filter((x) => x.finding && x.finding.severity === 'warning')
}

export { categoryKey }

/** Yearly cost of raising the lower-paid group's average until the gap is just under 5% (4.9%). Null if there is no gap to close. */
export function costToClose(cat: Employee[], target = 4.9): { cost: number; people: number; group: 'F' | 'M' } | null {
  const g = payGap(cat)
  if (g.gapPct === null || Math.abs(g.gapPct) <= target) return null
  const group = g.gapPct > 0 ? 'F' : 'M'
  const goal = group === 'F' ? g.meanM * (1 - target / 100) : g.meanF / (1 + target / 100)
  const lower = cat.filter((e) => e.gender === group)
  const perHour = goal - (group === 'F' ? g.meanF : g.meanM)
  return { cost: lower.reduce((s, e) => s + perHour * e.weeklyHours * 52, 0), people: lower.length, group }
}
