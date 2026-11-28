// Pay-change scenarios for evals and the demo: 10 gap-widening raises (planted), 10 neutral raises,
// and 2 raises dated 1 Jan 2027 that pass today's minimum wage but not the 2027 one (planted).
import { EU_COUNTRIES, type Employee, type PayChange } from '../domain/types'
import { categoryKey, hourly, payGap } from '../engine/gap'
import type { Company } from './generate'

export interface Scenario {
  id: string
  change: PayChange
  expected: string[] // rule ids that should fire (block/warning); [] = neutral
  note: string
}

const roundUp100 = (n: number) => Math.ceil(n / 100) * 100

export function buildScenarios(co: Company): Scenario[] {
  const plantedIds = new Set(co.planted.map((p) => p.id))
  const clean = co.employees.filter((e) => !plantedIds.has(e.id))
  const catOf = (e: Employee) => co.employees.filter((x) => categoryKey(x) === categoryKey(e))
  const out: Scenario[] = []
  const perCat = new Map<string, number>()

  // Widening: raise someone in the higher-paid group so the category's gap reaches ≥ 5.6%.
  for (const e of clean) {
    if (out.length >= 10) break
    if (!EU_COUNTRIES.includes(e.country) || e.gender === 'X' || e.contract === 'minijob') continue
    const cat = catOf(e)
    const g = payGap(cat)
    if (g.gapPct === null || Math.abs(g.gapPct) >= 4.5 || (perCat.get(categoryKey(e)) ?? 0) >= 2) continue
    const menAhead = g.gapPct >= 0
    if ((e.gender === 'M') !== menAhead) continue
    const target = 0.056
    // men ahead: meanM' = meanF / (1 − t); women ahead: meanF' = meanM × (1 + t) (|gap| = (meanF − meanM)/meanM)
    const newH = menAhead
      ? hourly(e) + (g.meanF / (1 - target) - g.meanM) * g.nM
      : hourly(e) + (g.meanM * (1 + target) - g.meanF) * g.nF
    const newPay = roundUp100(newH * e.weeklyHours * 52)
    const raise = newPay / e.annualPay - 1
    if (raise < 0.03 || raise > 0.3) continue
    perCat.set(categoryKey(e), (perCat.get(categoryKey(e)) ?? 0) + 1)
    out.push({
      id: `S-W${out.length + 1}`,
      change: { kind: 'raise', employee: e, newAnnualPay: newPay, effectiveDate: '2026-12-01', enteredBy: e.owner },
      expected: ['EU_PTD_ART10'],
      note: `+${(raise * 100).toFixed(1)}% raise widens ${categoryKey(e)} gap from ${g.gapPct.toFixed(1)}%`,
    })
  }

  // Neutral: +2% for someone in the lower-paid group of a category (narrows the gap).
  let n = 0
  for (const e of [...clean].reverse()) {
    if (n >= 10) break
    if (!EU_COUNTRIES.includes(e.country) || e.gender === 'X' || e.contract === 'minijob' || hourly(e) < 15) continue
    const g = payGap(catOf(e))
    if (g.gapPct === null || g.nF < 3 || g.nM < 3) continue
    const lowerPaid = g.gapPct >= 0 ? 'F' : 'M'
    if (e.gender !== lowerPaid) continue
    n++
    out.push({
      id: `S-N${n}`,
      change: { kind: 'raise', employee: e, newAnnualPay: Math.round(e.annualPay * 1.02), effectiveDate: '2026-12-01', enteredBy: e.owner },
      expected: [],
      note: `+2% raise for lower-paid group in ${categoryKey(e)} (narrows gap)`,
    })
  }

  // Effective-date trap: +1% raise dated 1 Jan 2027 still below €14.60/h.
  const nearMin = clean.filter((e) => e.country === 'DE' && e.contract === 'standard' && hourly(e) * 1.01 < 14.6 && hourly(e) >= 13.9)
  nearMin.slice(0, 2).forEach((e, i) =>
    out.push({
      id: `S-D${i + 1}`,
      change: { kind: 'raise', employee: e, newAnnualPay: Math.round(e.annualPay * 1.01), effectiveDate: '2027-01-01', enteredBy: e.owner },
      expected: ['DE_MIN_WAGE'],
      note: '+1% raise effective 1 Jan 2027: below the €14.60/h rate in force on that date',
    }),
  )
  return out
}
