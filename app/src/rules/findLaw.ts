// Finds minimum-pay amounts, their unit and their start date in the text of a law.
// Fixed patterns, no AI. It only suggests: a person checks each line against the quote before it is used.
import { LAWS, type Per } from './laws'

export interface Found {
  amount: number
  currency: string // '' when the text does not say
  per: Per | ''
  from: string // ISO date, or ''
  quote: string
  score: number
}
export interface LawGuess {
  code: string // country code, or ''
  found: Found[]
  maxHours?: { hours: number; quote: string }
}

const SYMBOL: [RegExp, string][] = [
  [/^(A\$|AU\$|AUD)$/i, 'AUD'], [/^(C\$|CA\$|CAD)$/i, 'CAD'], [/^(NZ\$|NZD)$/i, 'NZD'], [/^(R\$|BRL|reais)$/i, 'BRL'], [/^(US\$|USD)$/i, 'USD'], [/^(MX\$|MXN|pesos?)$/i, 'MXN'],
  [/^(€|EUR|euros?)$/i, 'EUR'], [/^(£|GBP|pounds?)$/i, 'GBP'], [/^(₹|INR|Rs\.?|rupees)$/i, 'INR'], [/^(₩|KRW|won|원)$/i, 'KRW'], [/^(¥|￥|JPY|yen|円)$/i, 'JPY'],
  [/^(zł|PLN|złotych|zł\.)$/i, 'PLN'], [/^(₺|TRY|TL|lira)$/i, 'TRY'], [/^(R|ZAR|rand)$/, 'ZAR'], [/^(\$|dollars?)$/i, ''],
]
const toCurrency = (s: string) => SYMBOL.find(([re]) => re.test(s))?.[1] ?? ''

const NUM = String.raw`\d{1,3}(?:[.,\u00a0\u202f ]\d{2,3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`
const BEFORE = String.raw`A\$|AU\$|C\$|CA\$|NZ\$|R\$|US\$|MX\$|€|£|₹|Rs\.?|₩|¥|￥|₺|\$|\b(?:EUR|GBP|INR|KRW|JPY|PLN|TRY|ZAR|AUD|CAD|NZD|BRL|USD|MXN)|\bR(?=\s?\d)`
const AFTER = String.raw`€|euros?\b|EUR\b|GBP\b|pounds?\b|zł|złotych|PLN\b|TL\b|TRY\b|won\b|원|yen\b|円|pesos?\b|reais\b|rand\b|dollars?\b|rupees\b|INR\b|USD\b|CAD\b|AUD\b|NZD\b|ZAR\b|BRL\b|MXN\b|KRW\b|JPY\b`
const MONEY = new RegExp(`(?:(${BEFORE})\\s?(${NUM}))|(?:(?<![\\d.,])(${NUM})\\s?(${AFTER}))`, 'gi')

/** "1.897,35", "1,897.35", "12,51" and "1 897,35" all read the way a person would. */
export function toNumber(s: string): number {
  let t = s.replace(/[\s\u00a0\u202f]/g, '')
  const dot = t.lastIndexOf('.')
  const comma = t.lastIndexOf(',')
  const last = Math.max(dot, comma)
  if (last >= 0) {
    const decimals = t.length - last - 1
    const both = dot >= 0 && comma >= 0
    if (both || decimals !== 3) t = decimals <= 2 ? `${t.slice(0, last).replace(/[.,]/g, '')}.${t.slice(last + 1)}` : t.replace(/[.,]/g, '')
    else t = t.replace(/[.,]/g, '')
  }
  return Number(t)
}

const UNIT: [Per, RegExp][] = [
  ['hour', /(?:per|an|a|each|for each|for every)\s+(?:\w+\s+)?hour|\/\s?h(?:ou)?r?\b|hourly|(?:par|de l['’]|l['’])\s?heure|horaire|(?:pro|je|die|brutto je)\s+(?:zeit)?stunde|stundenlohn|(?:por|la|a)\s+hora|per uur|uurloon|za\s+(?:każdą\s+)?godzin|godzinow|시간|時間/i],
  ['day', /(?:per|a|each)\s+day|daily|par jour|pro tag|por d[ií]a|diari[oa]s?|per dag|dziennie|günlük/i],
  ['week', /(?:per|a|each)\s+week|weekly|par semaine|pro woche|por semana|semanal|per week/i],
  ['month', /(?:per|a|each)\s+(?:calendar\s+)?month|monthly|par mois|mensuel|pro monat|monatlich|(?:por|al)\s+m[eê]s|mensu?al|per maand|miesięcz|aylık/i],
  ['year', /(?:per|a|each)\s+(?:year|annum)|annual|yearly|par an\b|pro jahr|jährlich|anual/i],
]
const MONTHS: Record<string, number> = {}
;[
  ['january', 'janvier', 'januar', 'enero', 'janeiro', 'januari', 'stycznia', 'ocak'], ['february', 'février', 'februar', 'febrero', 'fevereiro', 'februari', 'lutego', 'şubat'],
  ['march', 'mars', 'märz', 'marzo', 'março', 'maart', 'marca', 'mart'], ['april', 'avril', 'abril', 'kwietnia', 'nisan'], ['may', 'mai', 'mayo', 'maio', 'mei', 'maja', 'mayıs'],
  ['june', 'juin', 'juni', 'junio', 'junho', 'czerwca', 'haziran'], ['july', 'juillet', 'juli', 'julio', 'julho', 'lipca', 'temmuz'], ['august', 'août', 'agosto', 'augustus', 'sierpnia', 'ağustos'],
  ['september', 'septembre', 'septiembre', 'setembro', 'września', 'eylül'], ['october', 'octobre', 'oktober', 'octubre', 'outubro', 'października', 'ekim'],
  ['november', 'novembre', 'noviembre', 'novembro', 'listopada', 'kasım'], ['december', 'décembre', 'dezember', 'diciembre', 'dezembro', 'grudnia', 'aralık'],
].forEach((names, i) => names.forEach((n) => (MONTHS[n] = i + 1)))
const M = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')
const DATES = [
  { re: new RegExp(`(\\d{1,2})(?:st|nd|rd|th|er|º|\\.)?\\s+(?:day of\\s+)?(?:de\\s+)?(${M})\\s*,?\\s*(?:de\\s+)?(20\\d\\d)`, 'gi'), get: (m: RegExpMatchArray) => [m[3], MONTHS[m[2].toLowerCase()], m[1]] },
  { re: new RegExp(`(${M})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*,?\\s+(20\\d\\d)`, 'gi'), get: (m: RegExpMatchArray) => [m[3], MONTHS[m[1].toLowerCase()], m[2]] },
  { re: /(20\d\d)-(\d\d)-(\d\d)/g, get: (m: RegExpMatchArray) => [m[1], m[2], m[3]] },
  { re: /(\d{1,2})[./](\d{1,2})[./](20\d\d)/g, get: (m: RegExpMatchArray) => [m[3], m[2], m[1]] },
  { re: /(20\d\d)\s?[년年]\s?(\d{1,2})\s?[월月]\s?(\d{1,2})\s?[일日]/g, get: (m: RegExpMatchArray) => [m[1], m[2], m[3]] },
]
function datesIn(text: string) {
  return DATES.flatMap(({ re, get }) =>
    [...text.matchAll(re)].flatMap((m) => {
      const [y, mo, d] = get(m).map(Number)
      return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? [{ iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, at: m.index!, end: m.index! + m[0].length }] : []
    }),
  )
}

const ABOUT = /minimum[- ]?(?:hourly |monthly |daily )?(?:wage|rate|pay|salary|remuneration)|living wage|salaires? minimum|smic\b|mindestlohn|mindestentgelt|salario m[ií]nimo|sal[aá]rio[- ]m[ií]nimo|remunera[cç][aã]o m[ií]nima|minimumloon|minimumuurloon|wynagrodzeni\w* (?:za pracę|minimaln)|minimaln\w+ (?:wynagrodz|stawk)|asgari ücret|최저임금|最低賃金/i
/** Words that give the country away when the law does not name it in English. */
const NATIVE: Record<string, RegExp> = {
  DE: /mindestlohn|bundesgesetz/i, NL: /minimum(?:uur)?loon|staatscourant/i, FR: /salaire minimum de croissance|république française/i, PT: /república portuguesa|retribuição mínima/i, BR: /brasil/i,
  PL: /dz\. ?u\.|minimalne wynagrodzenie/i, MX: /méxico|conasami/i, TR: /asgari ücret/i, KR: /최저임금/, JP: /最低賃金/,
}
const NOT = /\bfine\b|penalt|not exceeding|overtime|apprentice|under (?:the age of )?\d\d|accommodation|lodging|board\b|deduct|bonus|geldbu(?:ß|ss)e|amende|\bmulta/i
const STARTS = /from|effective|as of|on and after|with effect|starting|beginning|commenc|(?:à compter|à partir) du|\bab\b|vom|a partir d|desde|met ingang van|per$|od dnia|\bon$/i

/** Nearest match to a position. Text after the amount is a little more likely to belong to it. */
const nearest = <T extends { at: number; end: number }>(xs: T[], from: number, to: number, reach: number) =>
  xs
    .map((x) => ({ x, d: x.at >= to ? x.at - to : x.end <= from ? (from - x.end) * 1.2 : 0 }))
    .filter((y) => y.d <= reach)
    .sort((a, b) => a.d - b.d)[0]?.x

export function findLaw(raw: string): LawGuess {
  const text = raw.replace(/-\n(?=\p{Ll})/gu, '').replace(/[ \t\n\r]+/g, ' ')
  const dates = datesIn(text).map((d) => ({ ...d, starts: STARTS.test(text.slice(Math.max(0, d.at - 26), d.at)) }))
  const seen = new Set<string>()
  const found: Found[] = []
  for (const m of text.matchAll(MONEY)) {
    const amount = toNumber(m[2] ?? m[3])
    const symbol = (m[1] ?? m[4]).trim()
    if (!(amount > 0) || amount > 1e8) continue
    const at = m.index!
    const end = at + m[0].length
    // Stay inside the sentence, so a fine or a bonus nearby is not mixed in.
    const back = text.slice(Math.max(0, at - 320), at)
    const head = back.split(/(?<!\b\d{1,2})[.;] /).pop()! // "4. The wage" and "1. Januar" are not sentence ends
    const tail = text.slice(end, end + 160).split(/[.;] (?=\p{Lu}|\()/u)[0]
    const about = ABOUT.test(head + ' ' + tail.slice(0, 90)) ? 4 : ABOUT.test(back) ? 2 : 0
    if (!about) continue
    const units = UNIT.flatMap(([per, re]) => [...text.slice(at - Math.min(at, 170), end + 90).matchAll(new RegExp(re.source, 'gi'))].map((u) => ({ per, at: at - Math.min(at, 170) + u.index!, end: at - Math.min(at, 170) + u.index! + u[0].length })))
    const per = nearest(units.filter((u) => u.at >= end), at, end, 45)?.per ?? nearest(units, at, end, 170)?.per ?? ''
    const day = nearest(dates.filter((d) => d.starts), at, end, 260) ?? nearest(dates, at, end, 160)
    const score = about + (per ? 2 : 0) + (day ? 1 : 0) + (day?.starts ? 1 : 0) - (NOT.test(head.slice(-90) + ' ' + tail.slice(0, 50)) ? 4 : 0)
    const key = `${amount}${per}${day?.iso}`
    if (score < 4 || seen.has(key)) continue
    seen.add(key)
    found.push({ amount, currency: toCurrency(symbol), per, from: day?.iso ?? '', quote: quoteAt(text, at, end), score })
  }

  const count = (l: { code: string; country: string }) => text.split(l.country.replace(/ \(.*/, '')).length - 1 + (NATIVE[l.code]?.test(text) ? 1 : 0)
  const country = LAWS.map((l) => ({ l, n: count(l) })).sort((a, b) => b.n - a.n)[0]
  const code = country.n ? country.l.code : ''
  // A plain "$" belongs to the country the document is about.
  const home = LAWS.find((l) => l.code === code)?.currency ?? ''
  const h = [...text.matchAll(/(\d{2})\s*(?:hours|heures|stunden|horas|uur)\b/gi)].find((x) => {
    const around = text.slice(Math.max(0, x.index! - 90), x.index! + 70)
    return Number(x[1]) >= 20 && Number(x[1]) <= 60 && /week|semaine|woche|semana/i.test(around) && /maximum|exceed|more than|limit|au[- ]delà|höchst|überschreiten|máxim/i.test(around)
  })
  return {
    code,
    found: merge(found.sort((a, b) => b.score - a.score || (b.from > a.from ? 1 : -1))).slice(0, 5).map((f) => ({ ...f, currency: f.currency || home })),
    maxHours: h && { hours: Number(h[1]), quote: quoteAt(text, h.index!, h.index! + h[0].length) },
  }
}

/** The same amount is often written twice, once with the date and once with the unit. */
function merge(all: Found[]): Found[] {
  const out: Found[] = []
  for (const f of all) {
    const same = out.find((x) => x.amount === f.amount && (!x.per || !f.per || x.per === f.per) && (!x.from || !f.from || x.from === f.from))
    if (same) Object.assign(same, { per: same.per || f.per, from: same.from || f.from, currency: same.currency || f.currency })
    else out.push({ ...f })
  }
  return out
}

function quoteAt(text: string, at: number, end: number) {
  const a = Math.max(0, at - 110)
  const b = Math.min(text.length, end + 80)
  return `${a ? '…' : ''}${text.slice(a, b).replace(/^\S*\s/, a ? '' : '$&').replace(/\s\S*$/, b < text.length ? '' : '$&').trim()}${b < text.length ? '…' : ''}`
}
