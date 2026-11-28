import { EU_COUNTRIES, type Employee, type Finding, type PayChange } from '../domain/types'
import { nextVersion, valueAt, versionAt } from '../rules/packs'
import { categoryKey, hourly, monthly, payGap, withChange } from './gap'

const r2 = (n: number) => Math.round(n * 100) / 100

// ---------- Germany ----------
export function checkDeMinWage(e: Employee, date: string): Finding[] {
  if (e.country !== 'DE') return []
  const min = valueAt('DE_MIN_WAGE', date)
  const h = hourly(e)
  const out: Finding[] = []
  if (!Number.isFinite(h)) return [{ ruleId: 'DE_MIN_WAGE', severity: 'block', facts: { hourly: null, min, missingHours: true } }]
  out.push({ ruleId: 'DE_MIN_WAGE', severity: h < min ? 'block' : 'pass', facts: { hourly: r2(h), min, date, shortfallAnnual: h < min ? r2((min - h) * e.weeklyHours * 52) : 0 } })
  const next = nextVersion('DE_MIN_WAGE', date)
  if (next && typeof next.value === 'number' && h >= min) {
    out.push({
      ruleId: 'DE_MIN_WAGE_NEXT',
      severity: h < next.value ? 'warning' : 'info',
      facts: { hourly: r2(h), next: next.value, effectiveFrom: next.effectiveFrom, requiredAnnual: r2(next.value * e.weeklyHours * 52) },
    })
  }
  return out
}

export function checkDeMinijob(e: Employee, date: string): Finding[] {
  if (e.country !== 'DE' || e.contract !== 'minijob') return []
  const limit = valueAt('DE_MINIJOB_LIMIT', date)
  const m = monthly(e)
  return [{ ruleId: 'DE_MINIJOB_LIMIT', severity: m > limit ? 'warning' : 'pass', facts: { monthly: r2(m), limit } }]
}

// ---------- Spain ----------
export function checkEsExtraPayments(e: Employee): Finding[] {
  if (e.country !== 'ES' || !e.es) return []
  const { paymentsPerYear, prorated, agreementAllowsProration, agreement } = e.es
  if (paymentsPerYear === 14) return [{ ruleId: 'ES_EXTRA_PAYMENTS', severity: 'pass', facts: { payments: 14 } }]
  if (!prorated) return [{ ruleId: 'ES_EXTRA_PAYMENTS', severity: 'block', facts: { payments: paymentsPerYear, agreement } }]
  return [
    {
      ruleId: 'ES_PRORRATEO',
      severity: agreementAllowsProration ? 'pass' : 'block',
      facts: { agreement, agreementAllowsProration },
    },
  ]
}

// ---------- India ----------
export function checkInWages50(e: Employee, date: string): Finding[] {
  if (e.country !== 'IN' || !e.in) return []
  const pct = valueAt('IN_WAGES_50', date)
  const ctc = e.annualPay
  const wages = e.in.basic + e.in.da + e.in.retaining
  const wagesPct = (wages / ctc) * 100
  const statutoryBase = Math.max(wages, (ctc * pct) / 100)
  const out: Finding[] = [
    {
      ruleId: 'IN_WAGES_50',
      severity: wagesPct < pct ? 'warning' : 'pass',
      facts: { wagesPct: r2(wagesPct), threshold: pct, currentBase: Math.round(wages), statutoryBase: Math.round(statutoryBase), ctc },
    },
  ]
  if (wagesPct < pct) {
    const ceiling = valueAt('IN_PF_CEILING', date)
    const pf = (annualBase: number) => Math.round(Math.min(annualBase / 12, ceiling) * 0.12)
    out.push({
      ruleId: 'IN_PF_CEILING',
      severity: 'info',
      facts: { pfBefore: pf(wages), pfAfter: pf(statutoryBase), ceiling, status: versionAt('IN_PF_CEILING', date)?.status ?? '' },
    })
  }
  return out
}

/** All per-employee rules for one record on a given date. */
export function employeeChecks(e: Employee, date: string): Finding[] {
  return [...checkDeMinWage(e, date), ...checkDeMinijob(e, date), ...checkEsExtraPayments(e), ...checkInWages50(e, date)]
}

// ---------- EU Pay Transparency: Art. 10 trigger ----------
export interface EngineOptions {
  /** Baseline mode: check against the rules in force on this date instead of the change's effective date. */
  ruleDate?: string
  /** Baseline mode: fire whenever the gap is ≥ 5%, even if the change narrows it. */
  naiveGap?: boolean
}

export function checkPayGap(change: PayChange, population: Employee[], opts: EngineOptions = {}): Finding[] {
  const e = change.employee
  if (!EU_COUNTRIES.includes(e.country)) return []
  if (change.effectiveDate < (versionAt('EU_PTD_ART10', change.effectiveDate)?.effectiveFrom ?? '9999')) return []
  const threshold = valueAt('EU_PTD_ART10', change.effectiveDate)
  const key = categoryKey(e)
  const inCat = (p: Employee[]) => p.filter((x) => categoryKey(x) === key)
  const before = payGap(inCat(population))
  const after = payGap(inCat(withChange(population, e, change.newAnnualPay)))
  const facts = { category: key, before: before.gapPct, after: after.gapPct, threshold, nM: after.nM, nF: after.nF }
  if (after.gapPct === null) return [{ ruleId: 'EU_PTD_ART10', severity: 'info', facts: { ...facts, insufficientData: true } }]
  const absB = Math.abs(before.gapPct ?? 0)
  const absA = Math.abs(after.gapPct)
  if (absA >= threshold && (opts.naiveGap || absA > absB)) return [{ ruleId: 'EU_PTD_ART10', severity: 'warning', needsJustification: true, facts }]
  if (absA >= threshold) return [{ ruleId: 'EU_PTD_ART10', severity: 'info', facts: { ...facts, alreadyAbove: true } }]
  return [{ ruleId: 'EU_PTD_ART10', severity: 'pass', facts }]
}

const ORDER = { block: 0, warning: 1, info: 2, pass: 3 } as const

/** The engine entry point: every check for one pay change, most severe first. */
export function checkPayChange(change: PayChange, population: Employee[], opts: EngineOptions = {}): Finding[] {
  const after = { ...change.employee, annualPay: change.newAnnualPay }
  return [...checkPayGap(change, population, opts), ...employeeChecks(after, opts.ruleDate ?? change.effectiveDate), ...checkRaiseBand(change)].sort((a, b) => ORDER[a.severity] - ORDER[b.severity])
}

/** Findings that count as errors (for evals and the summary strip). */
export const isError = (f: Finding) => f.severity === 'block' || f.severity === 'warning'

// ---------- Internal policy (not law; labelled "internal" in the UI) ----------
export const RAISE_BAND_PCT = 25
export function checkRaiseBand(change: PayChange): Finding[] {
  if (change.kind !== 'raise' || change.employee.annualPay <= 0) return []
  const pct = (change.newAnnualPay / change.employee.annualPay - 1) * 100
  return [{ ruleId: 'INT_RAISE_BAND', severity: pct > RAISE_BAND_PCT ? 'warning' : 'pass', facts: { pct: r2(pct), band: RAISE_BAND_PCT } }]
}

/** Highest annual pay (rounded down to €100) that keeps the category's |gap| at most threshold − 0.1 pp, so it reads clearly under 5%. */
export function maxPayUnderThreshold(change: PayChange, population: Employee[]): number | null {
  const at = (pay: number) => checkPayGap({ ...change, newAnnualPay: pay }, population)[0]
  const first = at(change.newAnnualPay)
  if (first?.severity !== 'warning') return null
  const limit = Number(first.facts.threshold) - 0.1
  const trig = (pay: number) => {
    const f = at(pay)
    return f?.severity === 'warning' || Math.abs(Number(f?.facts.after ?? 0)) > limit
  }
  let lo = Math.min(change.employee.annualPay, change.newAnnualPay)
  let hi = change.newAnnualPay
  if (trig(lo)) return null
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (trig(mid)) hi = mid
    else lo = mid
  }
  return Math.floor(lo / 100) * 100
}
