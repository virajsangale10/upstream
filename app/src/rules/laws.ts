// Minimum pay in 20 countries. One entry per country: the rate, the day it starts, and where it was read.
// Checked 27 Dec 2026. When a government publishes a new rate, add a version here and the whole app uses it.

export type Per = 'hour' | 'day' | 'week' | 'month' | 'year'
export interface Rate {
  from: string // first day this rate applies
  rate: number
  fullTime?: number // full-time weekly hours, if they changed with this rate
}
export interface PayLaw {
  code: string
  country: string
  currency: string
  per: Per
  versions: Rate[] // oldest first
  law: string
  sourceName: string
  sourceUrl: string
  /** Who the rate is for, in one line. */
  who: string
  /** The one thing that could make this answer wrong. */
  watch?: string
  /** Monthly payments in a year, where the law gives more than 12. */
  payments?: number
  /** Weekly hours that count as full time, used to scale monthly and daily rates for part-time work. */
  fullTime?: number
  /** Paid hours a year for each weekly hour. 52, unless the law also pays for a rest day. */
  hoursFactor?: number
  /** Set when a person added this law from their own document. */
  custom?: boolean
  maxHours?: number
}

export const LAWS_CHECKED = '2026-12-27'

export const LAWS: PayLaw[] = [
  {
    code: 'AU', country: 'Australia', currency: 'AUD', per: 'hour', versions: [{ from: '2026-07-01', rate: 26.44 }],
    law: 'Fair Work Act 2009, National Minimum Wage Order 2026', sourceName: 'Fair Work Ombudsman', sourceUrl: 'https://www.fairwork.gov.au/pay-and-wages/minimum-wages',
    who: 'Adults not covered by an award or agreement', watch: 'Most jobs are covered by an award, which can set a higher rate. Casual staff get at least 25% more.',
  },
  {
    code: 'BE', country: 'Belgium', currency: 'EUR', per: 'month', fullTime: 38, versions: [{ from: '2026-07-01', rate: 2233.61 }],
    law: 'Guaranteed average minimum monthly income (RMMMG/GGMMI), CBA no. 43', sourceName: 'Belgian employment ministry', sourceUrl: 'https://employment.belgium.be/en/themes/international/posting/working-conditions-be-respected-case-posting-belgium/remuneration',
    who: 'Age 18 and over', watch: 'Most sectors set their own higher minimum.',
  },
  {
    code: 'BR', country: 'Brazil', currency: 'BRL', per: 'month', payments: 13, fullTime: 44, versions: [{ from: '2026-01-01', rate: 1621 }, { from: '2027-01-01', rate: 1743, fullTime: 42 }],
    law: 'Decree 13.219/2026', sourceName: 'Exame', sourceUrl: 'https://exame.com/brasil/decreto-de-lula-oficializa-salario-minimo-de-r-1-743-para-2027/',
    who: 'All employees', watch: 'Yearly pay here includes the 13th salary. Some states and job types have a higher minimum.',
  },
  {
    code: 'CA', country: 'Canada (federal)', currency: 'CAD', per: 'hour', versions: [{ from: '2026-04-01', rate: 18.15 }],
    law: 'Canada Labour Code', sourceName: 'Government of Canada', sourceUrl: 'https://www.canada.ca/en/employment-social-development/news/2026/03/government-of-canada-raises-the-federal-minimum-wage.html',
    who: 'Federally regulated work, such as banks and airlines', watch: 'Most jobs follow the rate of the province instead.',
  },
  {
    code: 'FR', country: 'France', currency: 'EUR', per: 'hour', versions: [{ from: '2026-06-01', rate: 12.31 }, { from: '2026-12-01', rate: 12.51 }],
    law: 'SMIC, Decree 2026-1082', sourceName: 'Service-Public', sourceUrl: 'https://entreprendre.service-public.gouv.fr/actualites/A17008',
    who: 'Age 18 and over', watch: 'Another update can come on 1 January. I found none on 27 December. Hours above 35 a week are paid more, which is not checked here.',
  },
  {
    code: 'DE', country: 'Germany', currency: 'EUR', per: 'hour', versions: [{ from: '2026-01-01', rate: 13.9 }, { from: '2027-01-01', rate: 14.6 }],
    law: 'Mindestlohngesetz (MiLoG)', sourceName: 'German government', sourceUrl: 'https://www.bundesregierung.de/breg-de/aktuelles/mindestlohn-steigt-2391010',
    who: 'Age 18 and over', watch: 'Some sectors have a higher minimum.',
  },
  {
    code: 'GR', country: 'Greece', currency: 'EUR', per: 'month', payments: 14, fullTime: 40, versions: [{ from: '2026-04-01', rate: 920 }],
    law: 'Ministerial Decision 8934/2026', sourceName: 'Ius Laboris', sourceUrl: 'https://iuslaboris.com/insights/greece-minimum-wage-increase-april-2026/',
    who: 'All employees', watch: 'Yearly pay here means 14 payments. Years of service can raise the minimum. The next change usually comes in April.',
  },
  {
    code: 'IN', country: 'India', currency: 'INR', per: 'month', versions: [],
    law: 'Code on Wages, 2019, section 2(y)', sourceName: 'SCC Online', sourceUrl: 'https://www.scconline.com/blog/post/2026/05/19/code-on-wages-central-rules-2026-key-highlights-india/',
    who: 'All employees', watch: 'Minimum wages differ by state and skill, and I found no national floor figure. So this checks a different rule: basic pay counts as at least half of total pay.',
  },
  {
    code: 'IE', country: 'Ireland', currency: 'EUR', per: 'hour', versions: [{ from: '2026-01-01', rate: 14.15 }, { from: '2027-01-01', rate: 14.94 }],
    law: 'National Minimum Wage Order 2026', sourceName: 'Citizens Information', sourceUrl: 'https://www.citizensinformation.ie/en/employment/employment-rights-and-conditions/pay-and-employment/pay-inc-min-wage/',
    who: 'Age 20 and over',
  },
  {
    code: 'JP', country: 'Japan (Tokyo)', currency: 'JPY', per: 'hour', versions: [{ from: '2026-10-01', rate: 1280 }],
    law: 'Minimum Wage Act, Tokyo rate', sourceName: 'Tokyo Labour Bureau', sourceUrl: 'https://jsite.mhlw.go.jp/tokyo-hellowork/list/kiba/minimum-wage-information_2026.html',
    who: 'All workers in Tokyo', watch: 'Every prefecture has its own rate. Tokyo is the highest.',
  },
  {
    code: 'MX', country: 'Mexico', currency: 'MXN', per: 'day', fullTime: 48, versions: [{ from: '2026-01-01', rate: 315.04 }, { from: '2027-01-01', rate: 348.12 }],
    law: 'CONASAMI resolution for 2027', sourceName: 'IDC Online', sourceUrl: 'https://idconline.mx/laboral/2026/12/21/salarios-minimos-2027-oficializan-nuevos-montos',
    who: 'All workers outside the northern border zone', watch: 'The northern border zone is higher: 462.91 a day in 2027. The year-end bonus comes on top.',
  },
  {
    code: 'NL', country: 'Netherlands', currency: 'EUR', per: 'hour', versions: [{ from: '2026-07-01', rate: 14.99 }, { from: '2027-01-01', rate: 15.29 }],
    law: 'Wet minimumloon (WML)', sourceName: 'AWVN', sourceUrl: 'https://www.awvn.nl/wml/nieuws/minimumloon-stijgt-naar-1529-euro-per-uur/',
    who: 'Age 21 and over', watch: 'The 8% holiday allowance comes on top. The rate changes every January and July.',
  },
  {
    code: 'NZ', country: 'New Zealand', currency: 'NZD', per: 'hour', versions: [{ from: '2026-04-01', rate: 23.95 }],
    law: 'Minimum Wage Order 2026', sourceName: 'Employment New Zealand', sourceUrl: 'https://www.employment.govt.nz/news-and-updates/minimum-wage-is-increasing-on-1-april-2026',
    who: 'Age 16 and over, not on a starting-out rate', watch: 'The rate is reviewed every April. I found no April 2027 rate yet.',
  },
  {
    code: 'PL', country: 'Poland', currency: 'PLN', per: 'month', fullTime: 40, versions: [{ from: '2026-01-01', rate: 4806 }, { from: '2027-01-01', rate: 4950 }],
    law: 'Council of Ministers regulation, Dz.U. 2026 item 1213', sourceName: 'Zielona Linia (government)', sourceUrl: 'https://zielonalinia.gov.pl/wynagrodzenie-minimalne-w-2027-r/',
    who: 'Employment contracts', watch: 'Service contracts have a separate hourly rate: 32.30 in 2027.',
  },
  {
    code: 'PT', country: 'Portugal', currency: 'EUR', per: 'month', payments: 14, fullTime: 40, versions: [{ from: '2026-01-01', rate: 920 }, { from: '2027-01-01', rate: 970 }],
    law: 'Guaranteed minimum monthly pay (RMMG)', sourceName: 'DECO PROteste', sourceUrl: 'https://www.deco.proteste.pt/dinheiro/emprego/noticias/salario-minimo-2027-quais-valores',
    who: 'Mainland Portugal', watch: 'Yearly pay here means 14 payments. The 2027 rate was approved on 16 December. Madeira and the Azores are higher.',
  },
  {
    code: 'ZA', country: 'South Africa', currency: 'ZAR', per: 'hour', versions: [{ from: '2026-03-01', rate: 30.23 }],
    law: 'National Minimum Wage Act', sourceName: 'South African government', sourceUrl: 'https://www.gov.za/news/media-statements/minister-nomakhosazana-meth-increases-statutory-national-minimum-wage-r3023',
    who: 'Most workers', watch: 'A new rate is proposed for 1 March 2027 but is not final.',
  },
  {
    code: 'KR', country: 'South Korea', currency: 'KRW', per: 'hour', hoursFactor: 62.7, versions: [{ from: '2026-01-01', rate: 10320 }, { from: '2027-01-01', rate: 10700 }],
    law: 'Minimum Wage Act', sourceName: 'Korea JoongAng Daily', sourceUrl: 'https://www.koreajoongangdaily.com/korea/govt-sets-2027-minimum-wage-at-10700-won-per-hour/12809786',
    who: 'All workers', watch: 'Includes the paid weekly rest day: 209 paid hours a month for a 40-hour week.',
  },
  {
    code: 'TR', country: 'Türkiye', currency: 'TRY', per: 'month', fullTime: 45, versions: [{ from: '2026-01-01', rate: 33030 }, { from: '2027-01-01', rate: 42966 }],
    law: 'Minimum Wage Commission decision for 2027', sourceName: 'Alomaliye', sourceUrl: 'https://www.alomaliye.com/2026/12/22/2027-yili-asgari-ucreti-aciklandi/',
    who: 'All workers', watch: 'This is the gross monthly rate.',
  },
  {
    code: 'GB', country: 'United Kingdom', currency: 'GBP', per: 'hour', versions: [{ from: '2026-04-01', rate: 12.71 }, { from: '2027-04-01', rate: 13.21 }],
    law: 'National Living Wage', sourceName: 'GOV.UK', sourceUrl: 'https://www.gov.uk/government/news/lpc-recommendations-take-the-national-living-wage-to-1321',
    who: 'Age 21 and over', watch: 'Younger workers and apprentices have lower rates.',
  },
  {
    code: 'US', country: 'United States (federal)', currency: 'USD', per: 'hour', versions: [{ from: '2009-07-24', rate: 7.25 }],
    law: 'Fair Labor Standards Act', sourceName: 'US Department of Labor', sourceUrl: 'https://www.dol.gov/agencies/whd/minimum-wage',
    who: 'Most workers', watch: 'About 30 states and many cities are higher, and the higher rate applies. Check the state before you rely on this.',
  },
]

/** Laws a person added from their own document. Kept in the browser only. */
let mine: PayLaw[] = []
export const setMyLaws = (l: PayLaw[]) => void (mine = l)
export const lawFor = (code: string) => mine.find((l) => l.code === code) ?? LAWS.find((l) => l.code === code)
export const rateAt = (l: PayLaw, date: string): Rate | undefined => l.versions.filter((v) => v.from <= date).at(-1)
export const nextRate = (l: PayLaw, date: string): Rate | undefined => l.versions.find((v) => v.from > date)

/** The lowest legal yearly pay for these weekly hours, at one rate. */
export function minAnnual(l: PayLaw, r: Rate, weeklyHours: number): number {
  const share = Math.min(1, weeklyHours / (r.fullTime ?? l.fullTime ?? 40))
  switch (l.per) {
    case 'hour':
      // South Korea pays the weekly rest day only from 15 hours a week, and never for more than 8 hours.
      return l.hoursFactor && weeklyHours >= 15 ? r.rate * (weeklyHours * 52 + Math.min(weeklyHours, 40) * (l.hoursFactor - 52)) : r.rate * weeklyHours * 52
    case 'day':
      return r.rate * (l.custom ? 260 : 365) * share
    case 'week':
      return r.rate * 52 * share
    case 'month':
      return r.rate * (l.payments ?? 12) * share
    case 'year':
      return r.rate * share
  }
}

export interface PayAnswer {
  status: 'ok' | 'below' | 'later' | 'unknown'
  rate?: Rate
  next?: Rate
  /** This pay, in the law's own unit (per hour, per month…). */
  actual?: number
  required?: number // yearly
  requiredNext?: number // yearly, after the next change
  /** True when the pay meets today's rate but not the one on the start date. */
  fineToday?: boolean
  tooManyHours?: boolean
}

/** The one question this page answers: is this pay legal on the day it starts? */
export function checkPay(l: PayLaw, annualPay: number, weeklyHours: number, date: string, today = LAWS_CHECKED): PayAnswer {
  const tooManyHours = !!l.maxHours && weeklyHours > l.maxHours
  const rate = rateAt(l, date)
  const next = nextRate(l, date)
  if (!rate || !(weeklyHours > 0)) return { status: 'unknown', next, tooManyHours }
  const required = minAnnual(l, rate, weeklyHours)
  const actual = (annualPay / required) * rate.rate
  const now = rateAt(l, today)
  const below = annualPay < required - 0.005
  const requiredNext = next && minAnnual(l, next, weeklyHours)
  return {
    status: below ? 'below' : requiredNext && annualPay < requiredNext - 0.005 ? 'later' : 'ok',
    rate, next, actual, required, requiredNext, tooManyHours,
    fineToday: below && date > today && !!now && annualPay >= minAnnual(l, now, weeklyHours) - 0.005,
  }
}
