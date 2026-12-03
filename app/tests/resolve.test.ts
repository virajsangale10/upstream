import { describe, expect, it } from 'vitest'
import { generateCompany } from '../src/data/generate'
import { buildScenarios } from '../src/data/scenarios'
import type { Employee, PayChange } from '../src/domain/types'
import { checkPayChange, isError } from '../src/engine/checks'
import { payGap, categoryKey } from '../src/engine/gap'
import { costToClose } from '../src/engine/readiness'
import { fixesFor, openProblems, populationBefore } from '../src/engine/resolve'
import { narrator } from '../src/narrator/narrator'

const co = generateCompany()
const raise = (e: Employee, newAnnualPay: number, effectiveDate = '2026-12-01'): PayChange => ({ kind: 'raise', employee: e, newAnnualPay, effectiveDate, enteredBy: 'You' })
const planted = (rule: string) => co.employees.find((e) => e.id === co.planted.find((p) => p.ruleId === rule)!.id)!
const problem = (c: PayChange, rule: string) => checkPayChange(c, co.employees).find((f) => f.ruleId === rule && isError(f))!
const none = { justified: false, accepted: [] }

describe('one-click fixes', () => {
  const hero = co.employees.find((e) => e.id === co.heroId)!
  const lena = raise(hero, 84000, '2027-01-01')

  it('Lena: €73,900 keeps the gap under 5%', () => {
    const [fix] = fixesFor(problem(lena, 'EU_PTD_ART10'), lena, co.employees)
    expect(fix.change.newAnnualPay).toBe(73900)
    expect(fix.gapAfter!).toBeLessThan(5)
    expect(checkPayChange(fix.change, co.employees).filter(isError)).toEqual([])
  })
  it.each([
    ['DE_MIN_WAGE', 'set_pay'],
    ['DE_MINIJOB_LIMIT', 'regular_contract'],
    ['ES_EXTRA_PAYMENTS', 'fourteen_payments'],
    ['ES_PRORRATEO', 'fourteen_payments'],
    ['IN_WAGES_50', 'raise_basic'],
  ])('%s: the fix clears its own problem', (rule, id) => {
    const e = planted(rule)
    const c = raise(e, e.annualPay)
    const [fix] = fixesFor(problem(c, rule), c, co.employees)
    expect(fix.id).toBe(id)
    expect(checkPayChange(fix.change, co.employees).some((f) => f.ruleId === rule && isError(f))).toBe(false)
  })
  it('every fix offered for every scenario clears its problem and adds no block', () => {
    for (const s of buildScenarios(co))
      for (const f of checkPayChange(s.change, co.employees).filter(isError))
        for (const fix of fixesFor(f, s.change, co.employees)) {
          const after = checkPayChange(fix.change, co.employees)
          expect(after.some((x) => x.ruleId === f.ruleId && isError(x))).toBe(false)
          expect(after.some((x) => x.severity === 'block')).toBe(false)
        }
  })
  it('missing hours: no guess is offered', () => {
    const c = raise({ ...hero, weeklyHours: 0 }, 84000)
    expect(fixesFor(problem(c, 'DE_MIN_WAGE'), c, co.employees)).toEqual([])
  })
})

describe('what still needs a decision', () => {
  const block = { ruleId: 'DE_MIN_WAGE', severity: 'block' as const, facts: {} }
  const gap = { ruleId: 'EU_PTD_ART10', severity: 'warning' as const, needsJustification: true, facts: {} }
  const warn = { ruleId: 'IN_WAGES_50', severity: 'warning' as const, facts: {} }
  it('a block can never be accepted or justified away', () => expect(openProblems([block], { justified: true, accepted: ['DE_MIN_WAGE'] })).toEqual([block]))
  it('a gap needs a reason, not an accept', () => {
    expect(openProblems([gap], { justified: false, accepted: ['EU_PTD_ART10'] })).toEqual([gap])
    expect(openProblems([gap], { justified: true, accepted: [] })).toEqual([])
  })
  it('other warnings can be accepted', () => {
    expect(openProblems([warn], none)).toEqual([warn])
    expect(openProblems([warn], { justified: false, accepted: ['IN_WAGES_50'] })).toEqual([])
  })
})

describe('helpers', () => {
  it('an approved offer is not compared with itself', () => {
    const e = { ...co.employees[0], id: 'offer-x', annualPay: 50000 }
    const c: PayChange = { kind: 'offer', employee: { ...e, annualPay: 0 }, newAnnualPay: 50000, effectiveDate: '2026-12-01', enteredBy: 'You' }
    expect(populationBefore(c, [...co.employees, e]).some((x) => x.id === 'offer-x')).toBe(false)
  })
  it('the cost to close a gap really brings it to 4.9%', () => {
    const cat = co.employees.filter((e) => categoryKey(e) === 'DE:L5')
    const r = costToClose(cat)!
    const hours = cat.filter((e) => e.gender === r.group).reduce((s, e) => s + e.weeklyHours * 52, 0)
    const raised = cat.map((e) => (e.gender === r.group ? { ...e, annualPay: e.annualPay + (r.cost / hours) * e.weeklyHours * 52 } : e))
    expect(Math.abs(payGap(raised).gapPct!)).toBeCloseTo(4.9, 5)
  })
  it('a saved reason contains only what the person typed', () => expect(narrator.composeReason('Lena', 'performance', 'rated exceeds.')).toContain('performance: rated exceeds. The same'))
})
