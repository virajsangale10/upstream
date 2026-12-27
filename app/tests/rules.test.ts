import { describe, expect, it } from 'vitest'
import type { Employee } from '../src/domain/types'
import { checkDeMinijob, checkMinWage, checkInWages50, checkPayChange } from '../src/engine/checks'
import { lawFor, nextRate, rateAt } from '../src/rules/laws'
import { RULES, valueAt } from '../src/rules/packs'

const emp = (over: Partial<Employee> = {}): Employee => ({
  id: 'T-1', name: 'Test Person', role: 'Engineer', level: 'L2', country: 'DE', city: 'Berlin', gender: 'F',
  currency: 'EUR', annualPay: 50000, weeklyHours: 40, contract: 'standard', owner: 'Owner (Manager)', ...over,
})
const sev = (fs: { ruleId: string; severity: string }[], id: string) => fs.find((f) => f.ruleId === id)?.severity

describe('rule packs', () => {
  it('every rule stores country, value, effective date, source URL and status', () => {
    for (const r of RULES) {
      expect(r.country).toBeTruthy()
      expect(r.sourceUrl).toMatch(/^https:\/\//)
      for (const v of r.versions) {
        expect(v.value).toBeDefined()
        expect(v.effectiveFrom).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(['in_force', 'notified_rules_pending', 'eu_deadline_passed']).toContain(v.status)
      }
    }
  })
  it('resolves the DE minimum wage by effective date', () => {
    const de = lawFor('DE')!
    expect(rateAt(de, '2026-12-31')?.rate).toBe(13.9)
    expect(rateAt(de, '2027-01-01')?.rate).toBe(14.6)
    expect(nextRate(de, '2026-12-27')?.rate).toBe(14.6)
    expect(rateAt(de, '2025-12-31')).toBeUndefined()
  })
  it('stores the documented values', () => {
    expect(valueAt('DE_MINIJOB_LIMIT', '2026-12-31')).toBe(603)
    expect(valueAt('DE_MINIJOB_LIMIT', '2027-01-01')).toBe(633)
    expect(valueAt('EU_PTD_ART10', '2026-11-28')).toBe(5)
    expect(valueAt('IN_WAGES_50', '2026-11-28')).toBe(50)
    expect(valueAt('IN_PF_CEILING', '2026-09-16')).toBe(15000)
    expect(valueAt('IN_PF_CEILING', '2026-09-17')).toBe(25000)
  })
})

describe('DE minimum wage', () => {
  it('blocks below €13.90/h', () => expect(sev(checkMinWage(emp({ annualPay: 13.5 * 40 * 52 }), '2026-12-01'), 'MIN_WAGE')).toBe('block'))
  it('passes exactly at €13.90/h', () => expect(sev(checkMinWage(emp({ annualPay: 13.9 * 40 * 52 }), '2026-12-01'), 'MIN_WAGE')).toBe('pass'))
  it('warns about the 2027 rate when between €13.90 and €14.60', () => {
    const f = checkMinWage(emp({ annualPay: 14.2 * 40 * 52 }), '2026-12-01')
    expect(sev(f, 'MIN_WAGE')).toBe('pass')
    expect(sev(f, 'MIN_WAGE_NEXT')).toBe('warning')
  })
  it('uses €14.60/h for a change effective 1 Jan 2027', () => expect(sev(checkMinWage(emp({ annualPay: 14.2 * 40 * 52 }), '2027-01-01'), 'MIN_WAGE')).toBe('block'))
  it('uses contracted hours (part-time)', () => expect(sev(checkMinWage(emp({ annualPay: 22000, weeklyHours: 30 }), '2026-12-01'), 'MIN_WAGE')).toBe('pass'))
  it('blocks when hours are missing', () => expect(sev(checkMinWage(emp({ weeklyHours: 0 }), '2026-12-01'), 'MIN_WAGE')).toBe('block'))
  it('uses the law of the person\'s own country', () => {
    expect(sev(checkMinWage(emp({ country: 'NL', annualPay: 14.98 * 40 * 52 }), '2026-12-01'), 'MIN_WAGE')).toBe('block')
    expect(checkMinWage(emp({ country: 'IN', annualPay: 10000 }), '2026-12-01')).toEqual([]) // no national rate
  })
})

describe('DE minijob limit', () => {
  const mj = (monthly: number) => emp({ contract: 'minijob', annualPay: monthly * 12, weeklyHours: 10 })
  it('warns above €603/month', () => expect(sev(checkDeMinijob(mj(620), '2026-12-01'), 'DE_MINIJOB_LIMIT')).toBe('warning'))
  it('passes at exactly €603/month', () => expect(sev(checkDeMinijob(mj(603), '2026-12-01'), 'DE_MINIJOB_LIMIT')).toBe('pass'))
  it('ignores standard contracts', () => expect(checkDeMinijob(emp(), '2026-12-01')).toEqual([]))
})

describe('IN Code on Wages 50% rule', () => {
  const ind = (basicPct: number, daPct: number) => emp({ country: 'IN', currency: 'INR', annualPay: 1_200_000, in: { basic: 1_200_000 * basicPct, da: 1_200_000 * daPct, retaining: 0 } })
  it('warns when basic + DA < 50% and recalculates the statutory base', () => {
    const f = checkInWages50(ind(0.35, 0.05), '2026-12-01')
    expect(sev(f, 'IN_WAGES_50')).toBe('warning')
    expect(f[0].facts.statutoryBase).toBe(600_000)
    expect(sev(f, 'IN_PF_CEILING')).toBe('info')
    expect(f[1].facts.pfAfter).toBe(3000) // 12% of the ₹25,000 ceiling
  })
  it('passes at exactly 50%', () => expect(sev(checkInWages50(ind(0.4, 0.1), '2026-12-01'), 'IN_WAGES_50')).toBe('pass'))
})

describe('EU PTD Art. 10 trigger in a pay change', () => {
  // Category DE:L3. Men avg €30/h, women avg €29/h → gap 3.33%.
  const h = (x: number) => x * 40 * 52
  const pop = [
    emp({ id: 'm1', gender: 'M', level: 'L3', annualPay: h(30) }),
    emp({ id: 'm2', gender: 'M', level: 'L3', annualPay: h(30) }),
    emp({ id: 'f1', gender: 'F', level: 'L3', annualPay: h(29) }),
    emp({ id: 'f2', gender: 'F', level: 'L3', annualPay: h(29) }),
    emp({ id: 'x1', gender: 'M', level: 'L4', annualPay: h(90) }), // other category: ignored
    ...Array.from({ length: 95 }, (_, i) => emp({ id: `o${i}`, level: 'L1' })), // brings the office to 100 people
  ]
  const change = (id: string, newH: number) => ({ kind: 'raise' as const, employee: pop.find((e) => e.id === id)!, newAnnualPay: h(newH), effectiveDate: '2026-12-01', enteredBy: 'x' })
  it('fires and asks for justification when a raise widens the gap to ≥ 5%', () => {
    const f = checkPayChange(change('m1', 31.2), pop).find((x) => x.ruleId === 'EU_PTD_ART10')!
    expect(f.severity).toBe('warning')
    expect(f.needsJustification).toBe(true)
    expect(f.facts.before).toBeCloseTo(3.333, 2)
    expect(f.facts.after).toBeCloseTo(5.24, 1)
  })
  it('does not apply to an office under 100 people', () => {
    const f = checkPayChange(change('m1', 31.2), pop.slice(0, 99)).find((x) => x.ruleId === 'EU_PTD_ART10')!
    expect(f.severity).toBe('info')
    expect(f.facts.smallOffice).toBe(true)
  })
  it('passes when the gap stays under 5%', () => expect(sev(checkPayChange(change('m1', 30.5), pop), 'EU_PTD_ART10')).toBe('pass'))
  it('does not fire when a raise narrows the gap', () => expect(sev(checkPayChange(change('f1', 29.5), pop), 'EU_PTD_ART10')).toBe('pass'))
  it('counts an offer as a new member of the category', () => {
    const offer = { kind: 'offer' as const, employee: emp({ id: 'new', gender: 'M', level: 'L3' }), newAnnualPay: h(34), effectiveDate: '2026-12-01', enteredBy: 'x' }
    expect(sev(checkPayChange(offer, pop), 'EU_PTD_ART10')).toBe('warning')
  })
  it('does not run for non-EU entities', () => expect(sev(checkPayChange({ ...change('m1', 40), employee: { ...pop[0], country: 'IN' } }, pop), 'EU_PTD_ART10')).toBeUndefined())
})
