import { describe, expect, it } from 'vitest'
import type { Employee } from '../src/domain/types'
import { checkDeMinijob, checkDeMinWage, checkEsExtraPayments, checkInWages50, checkPayChange } from '../src/engine/checks'
import { nextVersion, RULES, valueAt, versionAt } from '../src/rules/packs'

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
        expect(['in_force', 'notified_rules_pending']).toContain(v.status)
      }
    }
  })
  it('resolves the DE minimum wage by effective date', () => {
    expect(valueAt('DE_MIN_WAGE', '2026-06-01')).toBe(13.9)
    expect(valueAt('DE_MIN_WAGE', '2026-12-31')).toBe(13.9)
    expect(valueAt('DE_MIN_WAGE', '2027-01-01')).toBe(14.6)
    expect(nextVersion('DE_MIN_WAGE', '2026-11-28')?.value).toBe(14.6)
    expect(versionAt('DE_MIN_WAGE', '2025-12-31')).toBeUndefined()
  })
  it('stores the documented values', () => {
    expect(valueAt('DE_MINIJOB_LIMIT', '2026-11-28')).toBe(603)
    expect(valueAt('EU_PTD_ART10', '2026-11-28')).toBe(5)
    expect(valueAt('IN_WAGES_50', '2026-11-28')).toBe(50)
    expect(versionAt('IN_WAGES_50', '2026-11-28')?.status).toBe('notified_rules_pending')
    expect(versionAt('IN_PF_CEILING', '2026-11-28')?.status).toBe('notified_rules_pending')
  })
})

describe('DE minimum wage', () => {
  it('blocks below €13.90/h', () => expect(sev(checkDeMinWage(emp({ annualPay: 13.5 * 40 * 52 }), '2026-12-01'), 'DE_MIN_WAGE')).toBe('block'))
  it('passes exactly at €13.90/h', () => expect(sev(checkDeMinWage(emp({ annualPay: 13.9 * 40 * 52 }), '2026-12-01'), 'DE_MIN_WAGE')).toBe('pass'))
  it('warns about the 2027 rate when between €13.90 and €14.60', () => {
    const f = checkDeMinWage(emp({ annualPay: 14.2 * 40 * 52 }), '2026-12-01')
    expect(sev(f, 'DE_MIN_WAGE')).toBe('pass')
    expect(sev(f, 'DE_MIN_WAGE_NEXT')).toBe('warning')
  })
  it('uses €14.60/h for a change effective 1 Jan 2027', () => expect(sev(checkDeMinWage(emp({ annualPay: 14.2 * 40 * 52 }), '2027-01-01'), 'DE_MIN_WAGE')).toBe('block'))
  it('uses contracted hours (part-time)', () => expect(sev(checkDeMinWage(emp({ annualPay: 22000, weeklyHours: 30 }), '2026-12-01'), 'DE_MIN_WAGE')).toBe('pass'))
  it('blocks when hours are missing', () => expect(sev(checkDeMinWage(emp({ weeklyHours: 0 }), '2026-12-01'), 'DE_MIN_WAGE')).toBe('block'))
  it('ignores other countries', () => expect(checkDeMinWage(emp({ country: 'NL', annualPay: 10000 }), '2026-12-01')).toEqual([]))
})

describe('DE minijob limit', () => {
  const mj = (monthly: number) => emp({ contract: 'minijob', annualPay: monthly * 12, weeklyHours: 10 })
  it('warns above €603/month', () => expect(sev(checkDeMinijob(mj(620), '2026-12-01'), 'DE_MINIJOB_LIMIT')).toBe('warning'))
  it('passes at exactly €603/month', () => expect(sev(checkDeMinijob(mj(603), '2026-12-01'), 'DE_MINIJOB_LIMIT')).toBe('pass'))
  it('ignores standard contracts', () => expect(checkDeMinijob(emp(), '2026-12-01')).toEqual([]))
})

describe('ES Art. 31 extra payments', () => {
  const es = (paymentsPerYear: 12 | 14, prorated: boolean, agreementAllowsProration: boolean) =>
    emp({ country: 'ES', es: { paymentsPerYear, prorated, agreementAllowsProration, agreement: 'Test agreement' } })
  it('passes 14 payments', () => expect(sev(checkEsExtraPayments(es(14, false, false)), 'ES_EXTRA_PAYMENTS')).toBe('pass'))
  it('blocks 12 payments with no extras', () => expect(sev(checkEsExtraPayments(es(12, false, true)), 'ES_EXTRA_PAYMENTS')).toBe('block'))
  it('passes prorated when the agreement allows it', () => expect(sev(checkEsExtraPayments(es(12, true, true)), 'ES_PRORRATEO')).toBe('pass'))
  it('blocks prorated when the agreement does not allow it', () => expect(sev(checkEsExtraPayments(es(12, true, false)), 'ES_PRORRATEO')).toBe('block'))
})

describe('IN Code on Wages 50% rule', () => {
  const ind = (basicPct: number, daPct: number) => emp({ country: 'IN', currency: 'INR', annualPay: 1_200_000, in: { basic: 1_200_000 * basicPct, da: 1_200_000 * daPct, retaining: 0 } })
  it('warns when basic + DA < 50% and recalculates the statutory base', () => {
    const f = checkInWages50(ind(0.35, 0.05), '2026-12-01')
    expect(sev(f, 'IN_WAGES_50')).toBe('warning')
    expect(f[0].facts.statutoryBase).toBe(600_000)
    expect(sev(f, 'IN_PF_CEILING')).toBe('info')
    expect(f[1].facts.status).toBe('notified_rules_pending')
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
  ]
  const change = (id: string, newH: number) => ({ kind: 'raise' as const, employee: pop.find((e) => e.id === id)!, newAnnualPay: h(newH), effectiveDate: '2026-12-01', enteredBy: 'x' })
  it('fires and asks for justification when a raise widens the gap to ≥ 5%', () => {
    const f = checkPayChange(change('m1', 31.2), pop).find((x) => x.ruleId === 'EU_PTD_ART10')!
    expect(f.severity).toBe('warning')
    expect(f.needsJustification).toBe(true)
    expect(f.facts.before).toBeCloseTo(3.333, 2)
    expect(f.facts.after).toBeCloseTo(5.24, 1)
  })
  it('passes when the gap stays under 5%', () => expect(sev(checkPayChange(change('m1', 30.5), pop), 'EU_PTD_ART10')).toBe('pass'))
  it('does not fire when a raise narrows the gap', () => expect(sev(checkPayChange(change('f1', 29.5), pop), 'EU_PTD_ART10')).toBe('pass'))
  it('counts an offer as a new member of the category', () => {
    const offer = { kind: 'offer' as const, employee: emp({ id: 'new', gender: 'M', level: 'L3' }), newAnnualPay: h(34), effectiveDate: '2026-12-01', enteredBy: 'x' }
    expect(sev(checkPayChange(offer, pop), 'EU_PTD_ART10')).toBe('warning')
  })
  it('does not run for non-EU entities', () => expect(sev(checkPayChange({ ...change('m1', 40), employee: { ...pop[0], country: 'IN' } }, pop), 'EU_PTD_ART10')).toBeUndefined())
})
