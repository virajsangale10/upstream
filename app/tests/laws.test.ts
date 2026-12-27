import { describe, expect, it } from 'vitest'
import { findLaw, toNumber } from '../src/rules/findLaw'
import { checkPay, lawFor, LAWS, minAnnual, nextRate, rateAt, type PayLaw } from '../src/rules/laws'
import { docxText } from '../src/rules/readDoc'

const law = (c: string) => lawFor(c)!

describe('20 countries', () => {
  it('has 20 countries, each with a source and rates in date order', () => {
    expect(LAWS).toHaveLength(20)
    expect(new Set(LAWS.map((l) => l.code)).size).toBe(20)
    for (const l of LAWS) {
      expect(l.sourceUrl).toMatch(/^https:\/\//)
      expect(l.versions.map((v) => v.from)).toEqual([...l.versions.map((v) => v.from)].sort())
      for (const v of l.versions) expect(v.rate).toBeGreaterThan(0)
    }
  })
  it('only India has no national rate', () => expect(LAWS.filter((l) => !l.versions.length).map((l) => l.code)).toEqual(['IN']))
})

describe('is this pay legal on the day it starts?', () => {
  it('UK: £26,700 for 40 hours is fine in March and illegal on 1 April 2027', () => {
    expect(checkPay(law('GB'), 26700, 40, '2027-03-31').status).toBe('later')
    const a = checkPay(law('GB'), 26700, 40, '2027-04-01', '2027-01-10')
    expect(a.status).toBe('below')
    expect(a.fineToday).toBe(true)
    expect(a.required).toBeCloseTo(13.21 * 40 * 52)
  })
  it('exactly the minimum passes', () => {
    for (const l of LAWS.filter((x) => x.versions.length)) {
      const last = l.versions.at(-1)!
      const h = last.fullTime ?? l.fullTime ?? 40
      expect(checkPay(l, minAnnual(l, last, h), h, last.from).status).toBe('ok')
      expect(checkPay(l, minAnnual(l, last, h) - 1, h, last.from).status).toBe('below')
    }
  })
  it('counts the payments the law asks for', () => {
    expect(minAnnual(law('PT'), { from: '', rate: 970 }, 40)).toBe(970 * 14)
    expect(minAnnual(law('BR'), rateAt(law('BR'), '2027-01-01')!, 42)).toBe(1743 * 13)
    expect(minAnnual(law('MX'), rateAt(law('MX'), '2027-01-01')!, 48)).toBeCloseTo(348.12 * 365)
  })
  it('South Korea: 209 paid hours a month for a 40-hour week', () => expect(minAnnual(law('KR'), { from: '', rate: 10320 }, 40) / 12).toBeCloseTo(10320 * 209, -4))
  it('scales a monthly rate for part-time work', () => expect(minAnnual(law('PL'), { from: '', rate: 4950 }, 20)).toBe(4950 * 12 * 0.5))
  it('says unknown before the first rate it has', () => expect(checkPay(law('IE'), 30000, 39, '2020-01-01').status).toBe('unknown'))
  it('knows the next change', () => {
    expect(nextRate(law('GB'), '2026-12-27')).toEqual({ from: '2027-04-01', rate: 13.21 })
    expect(nextRate(law('US'), '2026-12-27')).toBeUndefined()
  })
  it('flags hours over a limit from a person\'s own law', () => {
    const own: PayLaw = { ...law('GB'), code: 'my-1', custom: true, maxHours: 45 }
    expect(checkPay(own, 60000, 48, '2027-01-01').tooManyHours).toBe(true)
    expect(checkPay(own, 60000, 45, '2027-01-01').tooManyHours).toBe(false)
  })
})

describe('reading a law', () => {
  it.each([['1.897,35', 1897.35], ['1,897.35', 1897.35], ['12,51', 12.51], ['13.90', 13.9], ['10,320', 10320], ['1 897,35', 1897.35], ['1.743', 1743], ['1,04,500', 104500], ['970', 970]])('%s → %d', (s, n) => expect(toNumber(s)).toBe(n))
  const top = (t: string) => findLaw(t).found[0]
  it('English', () =>
    expect(top('Regulation 4. The hourly rate of the national minimum wage in the United Kingdom is £13.21 per hour with effect from 1 April 2027.')).toMatchObject({ amount: 13.21, currency: 'GBP', per: 'hour', from: '2027-04-01' }))
  it('German', () => expect(top('Die Höhe des Mindestlohns beträgt ab dem 1. Januar 2027 brutto 14,60 Euro je Zeitstunde.')).toMatchObject({ amount: 14.6, currency: 'EUR', per: 'hour', from: '2027-01-01' }))
  it('French', () => expect(top('A compter du 1er décembre 2026, le montant du salaire minimum de croissance est porté à 12,51 € l’heure.')).toMatchObject({ amount: 12.51, per: 'hour', from: '2026-12-01' }))
  it('Portuguese', () => expect(top('A partir de 1º de janeiro de 2027, o valor do salário mínimo será de R$ 1.743,00 mensal.')).toMatchObject({ amount: 1743, currency: 'BRL', per: 'month', from: '2027-01-01' }))
  it('two rates with two dates stay apart', () => {
    const f = findLaw('The minimum wage is €13.90 per hour from 1 January 2026. The minimum wage is €14.60 per hour from 1 January 2027.').found
    expect(f.map((x) => [x.amount, x.from]).sort()).toEqual([[13.9, '2026-01-01'], [14.6, '2027-01-01']])
  })
  it('a fine is not a wage', () => expect(findLaw('An employer who breaks this law is liable to a fine of $5,000. The minimum wage is $18.15 per hour.').found.map((x) => x.amount)).toEqual([18.15]))
  it('numbered paragraphs do not mix: lodging and fines are left out', () =>
    expect(findLaw('3. The minimum wage shall be €16.10 per hour from 1 March 2027. 4. A worker may be charged €38.50 per week for lodging. 5. An employer is liable to a fine of €5,000.').found.map((x) => x.amount)).toEqual([16.1]))
  it('finds nothing in a text without a wage', () => expect(findLaw('This contract costs €500 per month and starts on 1 May 2027.').found).toEqual([]))
  it('finds a weekly hours limit', () => expect(findLaw('No worker shall work more than 45 hours in any week.').maxHours?.hours).toBe(45))
  it('Word paragraphs and table cells become words', () => expect(docxText('<w:p><w:r><w:t>Minimum &amp; fair</w:t></w:r></w:p><w:tc><w:p><w:t>13.21</w:t></w:p></w:tc>').trim()).toBe('Minimum & fair\n13.21'))
})
