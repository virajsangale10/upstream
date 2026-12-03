import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...c: ClassValue[]) => twMerge(clsx(c))

export const money = (n: number, cur: 'EUR' | 'INR' = 'EUR', dp = 0) =>
  new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : 'en-GB', { style: 'currency', currency: cur, maximumFractionDigits: dp, minimumFractionDigits: dp }).format(n)

export const pct = (n: number | null | undefined, dp = 1) => (n === null || n === undefined ? 'n/a' : `${n.toFixed(dp)}%`)

export const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const COUNTRY_NAME = { DE: 'Germany', ES: 'Spain', NL: 'Netherlands', IN: 'India', EU: 'European Union' } as const

/** "L4" → "level 4" */
export const levelName = (l: string) => l.replace(/^L/, 'level ')
