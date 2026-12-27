// Turns a problem into changes a person can apply with one click. No text here: the Narrator words each option.
// Every fix is re-checked before it is offered, so a fix never leaves its own problem open or creates a new block.
import type { Employee, Finding, Justification, PayChange } from '../domain/types'
import { categoryKey, withChange } from './gap'
import { costToClose } from './readiness'
import { checkPayChange, checkPayGap, isError, maxPayUnderThreshold, RAISE_BAND_PCT } from './checks'

export type FixId = 'set_pay' | 'regular_contract' | 'raise_basic'
export interface Fix {
  id: FixId
  ruleId: string
  change: PayChange
  /** Gap after the fix, for offices where the pay-gap rule applies. */
  gapAfter?: number
}

/** The people to compare against: everyone as they were before this change. */
export const populationBefore = (change: PayChange, employees: Employee[]): Employee[] =>
  change.kind === 'raise'
    ? employees.map((x) => (x.id === change.employee.id ? { ...x, annualPay: change.employee.annualPay } : x))
    : employees.filter((x) => x.id !== change.employee.id)

/** An offer has no current pay to search from, so look outward from the offer in €100 steps. */
function nearestOfferPay(change: PayChange, population: Employee[]): number | null {
  const base = Math.round(change.newAnnualPay / 100) * 100
  for (let d = 100; d <= base * 0.4; d += 100)
    for (const pay of [base - d, base + d]) {
      const f = checkPayGap({ ...change, newAnnualPay: pay }, population)[0]
      if (f && !isError(f) && Math.abs(Number(f.facts.after)) <= Number(f.facts.threshold) - 0.1) return pay
    }
  return null
}

export function fixesFor(f: Finding, change: PayChange, population: Employee[]): Fix[] {
  const e = change.employee
  const pay = (n: number): Fix => ({ id: 'set_pay', ruleId: f.ruleId, change: { ...change, newAnnualPay: n } })
  const record = (id: FixId, patch: Partial<Employee>): Fix => ({ id, ruleId: f.ruleId, change: { ...change, employee: { ...e, ...patch } } })
  let out: Fix[] = []

  switch (f.ruleId) {
    case 'EU_PTD_ART10': {
      const n = change.kind === 'raise' ? maxPayUnderThreshold(change, population) : nearestOfferPay(change, population)
      if (n !== null && (change.kind !== 'raise' || n > e.annualPay)) out = [pay(n)]
      break
    }
    case 'MIN_WAGE':
      if (!f.facts.missingHours) out = [pay(Number(f.facts.requiredAnnual))]
      break
    case 'MIN_WAGE_NEXT':
      out = [pay(Math.ceil(Number(f.facts.requiredAnnual)))]
      break
    case 'DE_MINIJOB_LIMIT':
      out = [record('regular_contract', { contract: 'standard' })]
      break
    case 'IN_WAGES_50':
      if (e.in) out = [record('raise_basic', { in: { ...e.in, basic: Math.ceil((change.newAnnualPay * Number(f.facts.threshold)) / 100) - e.in.da - e.in.retaining } })]
      break
    case 'INT_RAISE_BAND':
      out = [pay(Math.floor((e.annualPay * (1 + RAISE_BAND_PCT / 100)) / 100) * 100)]
      break
  }

  const blockedNow = new Set(checkPayChange(change, population).filter((x) => x.severity === 'block').map((x) => x.ruleId))
  return out.flatMap((fix) => {
    const after = checkPayChange(fix.change, population)
    const bad = after.some((x) => (isError(x) && x.ruleId === f.ruleId) || (x.severity === 'block' && !blockedNow.has(x.ruleId)))
    if (bad) return []
    const gap = after.find((x) => x.ruleId === 'EU_PTD_ART10')?.facts.after
    return [{ ...fix, gapAfter: typeof gap === 'number' ? Math.abs(gap) : undefined }]
  })
}

/** Marks that the person chose to raise the lower-paid group instead of lowering this raise. */
export const REMEDY = 'EU_PTD_ART10:remedy'

/** Keep this raise and lift the lower-paid group's average until the gap is 4.9%. */
export function remedyFor(change: PayChange, population: Employee[]) {
  const after = withChange(population, change.employee, change.newAnnualPay)
  return costToClose(after.filter((x) => categoryKey(x) === categoryKey(change.employee)))
}

/** What is missing from a written reason, or null if someone else could check it. */
export function reasonProblem(reason: Justification['reason'], text: string): string | null {
  const t = text.trim()
  if (/\b(wom[ae]n|female|male|m[ae]n|gender|sex|pregnan\w*|maternity|paternity)\b/i.test(t)) return 'A reason cannot be about gender or family leave.'
  if (/\b(asked for|negotiat\w*|current salary|previous salary|last salary)\b/i.test(t)) return 'Asking for more, or an earlier salary, is a weak reason under pay-equality rules. Use the job or the results.'
  if (t.split(/\s+/).filter((w) => /\w{2,}/.test(w)).length < 4) return 'Add a little more detail, so someone else can check it.'
  if (reason !== 'scope' && !/\d/.test(t)) return 'Add a year, rating or number, so someone else can check it.'
  return null
}

export interface Settled {
  justified: boolean
  accepted: string[]
}

/** Problems still waiting for a decision. Blocks can only be fixed; a gap needs a reason; other warnings can be accepted. */
export const openProblems = (findings: Finding[], s: Settled) =>
  findings.filter(isError).filter((f) => f.severity === 'block' || (f.needsJustification ? !s.justified && !s.accepted.includes(REMEDY) : !s.accepted.includes(f.ruleId)))
