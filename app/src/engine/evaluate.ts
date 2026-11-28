import { AS_OF } from '../rules/packs'
import type { Company } from '../data/generate'
import type { Scenario } from '../data/scenarios'
import { checkPayChange, employeeChecks, isError, type EngineOptions } from './checks'

/** Rules scored by the eval (the ones with planted errors). Info/upcoming findings are not scored. */
export const SCORED = ['DE_MIN_WAGE', 'DE_MINIJOB_LIMIT', 'ES_EXTRA_PAYMENTS', 'ES_PRORRATEO', 'IN_WAGES_50', 'EU_PTD_ART10']

export interface RuleScore { ruleId: string; tp: number; fp: number; fn: number }

/** Replays every record (as if each were entered today) and every pay-change scenario, against the labels. */
export function evaluate(co: Company, scenarios: Scenario[], opts: EngineOptions = {}) {
  const score = new Map(SCORED.map((r) => [r, { ruleId: r, tp: 0, fp: 0, fn: 0 }]))
  const misses: string[] = []
  const falseAlarms: string[] = []
  const tally = (id: string, expected: string[], fired: string[]) => {
    for (const r of SCORED) {
      const exp = expected.includes(r)
      const got = fired.includes(r)
      const s = score.get(r)!
      if (exp && got) s.tp++
      else if (exp) { s.fn++; misses.push(`${id} ${r}`) }
      else if (got) { s.fp++; falseAlarms.push(`${id} ${r}`) }
    }
  }
  for (const e of co.employees) {
    const fired = employeeChecks(e, AS_OF).filter(isError).map((f) => f.ruleId)
    tally(e.id, co.planted.filter((p) => p.id === e.id).map((p) => p.ruleId), fired)
  }
  for (const s of scenarios) {
    const fired = checkPayChange(s.change, co.employees, opts).filter(isError).map((f) => f.ruleId)
    tally(s.id, s.expected, fired)
  }
  const rows = [...score.values()]
  const sum = (k: 'tp' | 'fp' | 'fn') => rows.reduce((a, r) => a + r[k], 0)
  const tp = sum('tp'), fp = sum('fp'), fn = sum('fn')
  return { rows, tp, fp, fn, recall: tp / (tp + fn || 1), precision: tp / (tp + fp || 1), misses, falseAlarms, cases: co.employees.length + scenarios.length }
}
