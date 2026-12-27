import { describe, expect, it } from 'vitest'
import type { Employee } from '../src/domain/types'
import { hourly, median, medianGap, payGap, quartileShares, withChange } from '../src/engine/gap'
import { reportingBand } from '../src/engine/readiness'
import { generateCompany, GAP_TARGETS } from '../src/data/generate'
import { buildScenarios } from '../src/data/scenarios'
import { evaluate } from '../src/engine/evaluate'

const e = (id: string, gender: Employee['gender'], annualPay: number, weeklyHours = 40): Employee => ({
  id, name: id, role: 'r', level: 'L1', country: 'DE', city: 'c', gender, currency: 'EUR', annualPay, weeklyHours, contract: 'standard', owner: 'o',
})

describe('gap maths', () => {
  it('hourly = annual ÷ (hours × 52)', () => expect(hourly(e('a', 'M', 41600))).toBe(20))
  it('mean gap = (mean M − mean F) ÷ mean M', () => {
    const g = payGap([e('m1', 'M', 41600), e('m2', 'M', 62400), e('f1', 'F', 41600)]) // M avg 25, F 20
    expect(g.gapPct).toBeCloseTo(20)
    expect([g.nM, g.nF]).toEqual([2, 1])
  })
  it('compares hourly, so part-time is not a gap', () => expect(payGap([e('m', 'M', 41600, 40), e('f', 'F', 20800, 20)]).gapPct).toBeCloseTo(0))
  it('is negative when women are paid more', () => expect(payGap([e('m', 'M', 40000), e('f', 'F', 44000)]).gapPct).toBeCloseTo(-10))
  it('is null when a group is empty and excludes unrecorded gender', () => {
    const g = payGap([e('m', 'M', 40000), e('x', 'X', 10000)])
    expect(g.gapPct).toBeNull()
    expect(g.nUnrecorded).toBe(1)
  })
  it('median and median gap', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([1, 2, 3, 4])).toBe(2.5)
    expect(medianGap([e('m1', 'M', 41600), e('m2', 'M', 62400), e('f', 'F', 41600)])).toBeCloseTo(20)
  })
  it('quartile shares split the population into four pay bands', () => {
    const pop = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => e(`p${i}`, i <= 4 ? 'F' : 'M', i * 10000))
    expect(quartileShares(pop).map((q) => q.femalePct)).toEqual([100, 100, 0, 0])
  })
  it('withChange replaces for a raise and appends for an offer', () => {
    const pop = [e('a', 'M', 1)]
    expect(withChange(pop, pop[0], 5)).toEqual([{ ...pop[0], annualPay: 5 }])
    expect(withChange(pop, e('b', 'F', 0), 7)).toHaveLength(2)
  })
})

describe('Art. 9 reporting bands', () => {
  it.each([
    [300, 'EU_PTD_ART9_250', '2027-06-07'],
    [250, 'EU_PTD_ART9_250', '2027-06-07'],
    [151, 'EU_PTD_ART9_150', '2027-06-07'],
    [100, 'EU_PTD_ART9_100', '2031-06-07'],
    [99, null, null],
  ])('%i workers → %s', (n, id, first) => {
    const b = reportingBand(n)
    expect(b.ruleId).toBe(id)
    expect(b.firstReport).toBe(first)
  })
})

describe('Northwind Labs generator', () => {
  const co = generateCompany()
  it('is repeatable', () => expect(generateCompany().employees).toEqual(co.employees))
  it('has ~300 employees across DE, FR, NL, IN', () => {
    expect(co.employees.length).toBeGreaterThanOrEqual(280)
    expect(new Set(co.employees.map((x) => x.country))).toEqual(new Set(['DE', 'FR', 'NL', 'IN']))
  })
  it('calibrates each EU entity gap to within 1.5 pp of the public target', () => {
    for (const c of ['DE', 'FR', 'NL'] as const) expect(Math.abs(co.calibration[c].actual - GAP_TARGETS[c])).toBeLessThanOrEqual(1.5)
  })
  it('plants ~30 known errors (records + scenarios)', () => {
    const scen = buildScenarios(co)
    const n = co.planted.length + scen.filter((s) => s.expected.length).length
    expect(n).toBeGreaterThanOrEqual(28)
    expect(scen.filter((s) => s.id.startsWith('S-N'))).toHaveLength(10) // narrow a gap
    expect(scen.filter((s) => s.id.startsWith('S-S'))).toHaveLength(4) // office too small for the rule
    expect(scen.filter((s) => !s.expected.length)).toHaveLength(14)
  })
  it('eval: the engine catches every planted error with no false positives', () => {
    const r = evaluate(co, buildScenarios(co))
    expect(r.recall).toBe(1)
    expect(r.precision).toBe(1)
  })
})
