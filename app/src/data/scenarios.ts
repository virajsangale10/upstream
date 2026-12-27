// Pay-change scenarios for evals and the demo: gap-widening raises (planted), the same raises in an office too small for the rule, 10 neutral raises,
// and 2 raises dated 1 Jan 2027 that pass today's minimum wage but not the 2027 one (planted).
import { EU_COUNTRIES, type Employee, type PayChange } from '../domain/types'
import { ART10_MIN_HEADCOUNT } from '../engine/checks'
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

  const big = (e: Employee) => co.employees.filter((x) => x.country === e.country).length >= ART10_MIN_HEADCOUNT
  let wide = 0
  let small = 0

  // Widening: raise someone in the higher-paid group so the category's gap reaches ≥ 5.6%.
  // In an office under 100 people the same raise must NOT be flagged (Art. 9 and 10 do not cover it).
  for (const e of clean) {
    if (big(e) ? wide >= 10 : small >= 4) continue
    if (!EU_COUNTRIES.includes(e.country) || e.gender === 'X' || e.contract === 'minijob') continue
    const cat = catOf(e)
    const g = payGap(cat)
    if (g.gapPct === null || Math.abs(g.gapPct) >= 4.5 || (perCat.get(categoryKey(e)) ?? 0) >= 4) continue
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
      id: big(e) ? `S-W${++wide}` : `S-S${++small}`,
      change: { kind: 'raise', employee: e, newAnnualPay: newPay, effectiveDate: '2026-12-01', enteredBy: e.owner },
      expected: big(e) ? ['EU_PTD_ART10'] : [],
      note: `${big(e) ? '' : 'Office under 100 people, rule does not apply: '}+${(raise * 100).toFixed(1)}% raise widens ${categoryKey(e)} gap from ${g.gapPct.toFixed(1)}%`,
    })
  }

  // Neutral: +2% for someone in the lower-paid group of a category (narrows the gap).
  let n = 0
  for (const e of [...clean].reverse()) {
    if (n >= 10) break
    if (!EU_COUNTRIES.includes(e.country) || e.gender === 'X' || e.contract === 'minijob' || hourly(e) < 15 || !big(e)) continue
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
      expected: ['MIN_WAGE'],
      note: '+1% raise effective 1 Jan 2027: below the €14.60/h rate in force on that date',
    }),
  )
  return out
}
