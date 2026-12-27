import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { lawFor } from './rules/laws'

export const cn = (...c: ClassValue[]) => twMerge(clsx(c))

export const money = (n: number, cur = 'EUR', dp = 0) =>
  new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency: cur, maximumFractionDigits: dp, minimumFractionDigits: dp }).format(n)

export const pct = (n: number | null | undefined, dp = 1) => (n === null || n === undefined ? 'n/a' : `${n.toFixed(dp)}%`)

export const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const countryName = (code: string) => (code === 'EU' ? 'European Union' : lawFor(code)?.country ?? code)
/** "in the Netherlands", "in France" */
export const inCountry = (code: string) => `in ${['NL', 'GB', 'US'].includes(code) ? 'the ' : ''}${countryName(code)}`

/** Money with cents only when there are some: €14.60, ₩10,320, €920 */
export const exact = (n: number, cur: string) => money(n, cur, Math.abs(n % 1) > 0.004 ? 2 : 0)

/** "L4" → "level 4" */
export const levelName = (l: string) => l.replace(/^L/, 'level ')
