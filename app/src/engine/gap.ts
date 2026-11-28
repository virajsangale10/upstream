import type { Employee } from '../domain/types'

/** Gross hourly pay: annual pay ÷ (contracted weekly hours × 52). */
export const hourly = (e: Pick<Employee, 'annualPay' | 'weeklyHours'>): number =>
  e.weeklyHours > 0 ? e.annualPay / (e.weeklyHours * 52) : NaN

export const monthly = (e: Pick<Employee, 'annualPay'>): number => e.annualPay / 12

/** Category of workers used for Art. 10: legal entity (country) × job level. */
export const categoryKey = (e: Pick<Employee, 'country' | 'level'>): string => `${e.country}:${e.level}`

export interface GapResult {
  /** (mean male hourly − mean female hourly) ÷ mean male hourly × 100. Positive = men paid more. */
  gapPct: number | null
  meanM: number
  meanF: number
  nM: number
  nF: number
  nUnrecorded: number
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export function median(xs: number[]): number {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Mean gender pay gap on gross hourly pay (Directive 2023/970, Art. 3 & 9). Null if either group is empty. */
export function payGap(emps: Employee[]): GapResult {
  const m = emps.filter((e) => e.gender === 'M').map(hourly)
  const f = emps.filter((e) => e.gender === 'F').map(hourly)
  const meanM = mean(m)
  const meanF = mean(f)
  return {
    gapPct: m.length && f.length ? ((meanM - meanF) / meanM) * 100 : null,
    meanM,
    meanF,
    nM: m.length,
    nF: f.length,
    nUnrecorded: emps.filter((e) => e.gender === 'X').length,
  }
}

export function medianGap(emps: Employee[]): number | null {
  const m = emps.filter((e) => e.gender === 'M').map(hourly)
  const f = emps.filter((e) => e.gender === 'F').map(hourly)
  if (!m.length || !f.length) return null
  const mm = median(m)
  return ((mm - median(f)) / mm) * 100
}

/** Share of women in each pay quartile (Art. 9(1)(f)), lowest quartile first. */
export function quartileShares(emps: Employee[]): { q: number; femalePct: number; n: number }[] {
  const s = emps.filter((e) => e.gender !== 'X').sort((a, b) => hourly(a) - hourly(b))
  return [0, 1, 2, 3].map((q) => {
    const part = s.slice(Math.floor((q * s.length) / 4), Math.floor(((q + 1) * s.length) / 4))
    return { q: q + 1, femalePct: part.length ? (part.filter((e) => e.gender === 'F').length / part.length) * 100 : 0, n: part.length }
  })
}

/** Apply a pay change to a population and return the new population (raise replaces, offer/hire adds). */
export function withChange(pop: Employee[], emp: Employee, newAnnualPay: number): Employee[] {
  const after = { ...emp, annualPay: newAnnualPay }
  return pop.some((e) => e.id === emp.id) ? pop.map((e) => (e.id === emp.id ? after : e)) : [...pop, after]
}
