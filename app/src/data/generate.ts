// Northwind Labs: a synthetic company. No real people. Seeded and repeatable.
// Gender mix per level is calibrated so each EU entity's unadjusted gap lands near public national figures.
import { LEVELS, type Country, type Employee, type Gender, type Justification, type Level } from '../domain/types'
import { payGap } from '../engine/gap'
import { between, mulberry32, type Rng } from './rng'

export const SEED = 20261128

/** Approx. unadjusted gender pay gap by country, rounded (Eurostat, earn_gr_gpgr2, latest year; confirm before citing). */
export const GAP_TARGETS: Record<'DE' | 'ES' | 'NL', number> = { DE: 18, ES: 9, NL: 13 }

/** A planted error: the record (or scenario) and the rule that should catch it. */
export interface Planted {
  id: string // employee id or scenario id
  ruleId: string
  note: string
}

const NAMES: Record<Country, { F: string[]; M: string[]; last: string[] }> = {
  DE: {
    F: ['Lena', 'Anna', 'Laura', 'Julia', 'Sarah', 'Katharina', 'Lisa', 'Marie', 'Sophie', 'Hannah', 'Mia', 'Clara'],
    M: ['Tom', 'Jonas', 'Lukas', 'Felix', 'Maximilian', 'Paul', 'Leon', 'Jan', 'Tim', 'Niklas', 'Moritz', 'Elias'],
    last: ['Fischer', 'Becker', 'Wagner', 'Schulz', 'Hoffmann', 'Koch', 'Richter', 'Klein', 'Wolf', 'Neumann', 'Schwarz', 'Braun', 'Zimmermann', 'Krüger', 'Hartmann', 'Lange'],
  },
  ES: {
    F: ['Lucía', 'María', 'Paula', 'Laura', 'Carmen', 'Elena', 'Sara', 'Marta', 'Ana', 'Isabel', 'Irene', 'Nuria'],
    M: ['Pablo', 'Javier', 'Daniel', 'Alejandro', 'David', 'Carlos', 'Sergio', 'Adrián', 'Manuel', 'Diego', 'Álvaro', 'Hugo'],
    last: ['García', 'Fernández', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Ruiz', 'Díaz', 'Moreno', 'Romero', 'Navarro', 'Torres', 'Ramos'],
  },
  NL: {
    F: ['Emma', 'Sanne', 'Lotte', 'Anouk', 'Fleur', 'Julia', 'Eva', 'Lisa', 'Noor', 'Femke'],
    M: ['Daan', 'Bram', 'Lars', 'Sem', 'Thijs', 'Ruben', 'Jesse', 'Niels', 'Joost', 'Pieter'],
    last: ['de Jong', 'Jansen', 'de Vries', 'van den Berg', 'Bakker', 'Visser', 'Smit', 'Meijer', 'Mulder', 'de Boer', 'Dekker', 'Bos'],
  },
  IN: {
    F: ['Priya', 'Ananya', 'Kavya', 'Sneha', 'Divya', 'Neha', 'Pooja', 'Meera', 'Ishita', 'Riya'],
    M: ['Arjun', 'Rohan', 'Vikram', 'Rahul', 'Aditya', 'Karan', 'Siddharth', 'Nikhil', 'Varun', 'Kabir'],
    last: ['Sharma', 'Iyer', 'Patel', 'Reddy', 'Nair', 'Gupta', 'Rao', 'Menon', 'Kulkarni', 'Desai', 'Joshi', 'Bose'],
  },
}
const NEUTRAL = ['Alex', 'Sam', 'Kim', 'Robin', 'Charlie', 'Noa']

const CITIES: Record<Country, string[]> = { DE: ['Berlin', 'Munich'], ES: ['Madrid', 'Barcelona'], NL: ['Amsterdam'], IN: ['Bengaluru', 'Pune'] }
const OWNERS: Record<Country, string[]> = {
  DE: ['Tom Becker (Manager)', 'Julia Hartmann (HR Partner)'],
  ES: ['Carmen Ruiz (HR Partner)', 'Javier Torres (Manager)'],
  NL: ['Sanne Visser (HR Partner)'],
  IN: ['Meera Iyer (HR Partner)', 'Rohan Gupta (Recruiter)'],
}
const ROLES: Record<Level, string[]> = {
  L1: ['Support Associate', 'Operations Associate', 'Junior Engineer'],
  L2: ['Engineer', 'Account Executive', 'Payroll Specialist', 'Analyst'],
  L3: ['Engineer II', 'Product Designer', 'Senior Analyst', 'Account Manager'],
  L4: ['Senior Engineer', 'Senior Product Manager', 'Finance Manager', 'Senior Designer'],
  L5: ['Staff Engineer', 'Engineering Manager', 'Head of Sales Ops'],
  L6: ['Principal Engineer', 'Director of Engineering', 'VP Finance'],
}

// Full-time annual bands (DE in EUR). ES and NL scale; IN in INR CTC.
const BAND_DE: Record<Level, [number, number]> = { L1: [31000, 37000], L2: [42000, 52000], L3: [54000, 66000], L4: [68000, 84000], L5: [88000, 108000], L6: [115000, 145000] }
const SCALE: Record<'DE' | 'ES' | 'NL', number> = { DE: 1, ES: 0.62, NL: 0.96 }
const BAND_IN: Record<Level, [number, number]> = { L1: [450000, 700000], L2: [800000, 1200000], L3: [1400000, 2200000], L4: [2400000, 3600000], L5: [3800000, 5500000], L6: [6000000, 9000000] }
const LEVEL_MIX = [0.2, 0.25, 0.24, 0.16, 0.1, 0.05]

// Categories where within-level pay for women runs lower (creates Art. 10 cases for the readiness view).
const WEAK_CATEGORIES: Record<string, number> = { 'DE:L4': 1.06, 'DE:L5': 0.91, 'ES:L3': 0.94, 'NL:L2': 0.92 }

interface Slot {
  level: Level
  kind: 'regular' | 'nearMin' | 'minijob'
  uGender: number
  uPos: number
  uPart: number
  uName: [number, number]
}

const HEADCOUNT = { DE: 151, ES: 103, NL: 40, IN: 36 }

function levelFor(r: Rng): Level {
  let u = r()
  for (let i = 0; i < LEVELS.length; i++) {
    u -= LEVEL_MIX[i]
    if (u <= 0) return LEVELS[i]
  }
  return 'L3'
}

function makeSlots(r: Rng, country: Country, n: number): Slot[] {
  const slots: Slot[] = []
  const special = country === 'DE' ? [...Array(12).fill('nearMin'), ...Array(8).fill('minijob')] : []
  for (let i = 0; i < n; i++) {
    const kind = (special[i] ?? 'regular') as Slot['kind']
    slots.push({ level: kind === 'regular' ? levelFor(r) : 'L1', kind, uGender: r(), uPos: r(), uPart: r(), uName: [r(), r()] })
  }
  return slots
}

/** Probability that a slot is filled by a woman: falls with level as skew s rises (0 = parity). */
const pFemale = (level: Level, s: number, kind: Slot['kind']) => {
  const i = LEVELS.indexOf(level)
  const base = 0.5 + s * ((2.5 - i) / 2.5) * 0.4 + (kind === 'regular' ? 0 : 0.15)
  return Math.min(0.92, Math.max(0.08, base))
}

function build(country: Country, slots: Slot[], s: number, catNoise: Record<string, number>): Employee[] {
  const used = new Set<string>()
  return slots.map((sl, i) => {
    const gender: Gender = sl.uGender > 0.985 ? 'X' : sl.uGender < pFemale(sl.level, s, sl.kind) ? 'F' : 'M'
    const pool = NAMES[country]
    let first = gender === 'X' ? NEUTRAL[Math.floor(sl.uName[0] * NEUTRAL.length)] : pool[gender][Math.floor(sl.uName[0] * pool[gender].length)]
    let last = pool.last[Math.floor(sl.uName[1] * pool.last.length)]
    let name = `${first} ${last}`
    for (let k = 1; used.has(name); k++) name = `${first} ${pool.last[(Math.floor(sl.uName[1] * pool.last.length) + k) % pool.last.length]}`
    used.add(name)
    const key = `${country}:${sl.level}`
    const femaleFactor = gender === 'F' ? WEAK_CATEGORIES[key] ?? catNoise[key] : 1
    const id = `${country}-${String(i + 1).padStart(3, '0')}`
    const role = ROLES[sl.level][Math.floor(sl.uPos * 997) % ROLES[sl.level].length]
    const city = CITIES[country][Math.floor(sl.uPart * 991) % CITIES[country].length]
    const owner = OWNERS[country][Math.floor(sl.uName[1] * 983) % OWNERS[country].length]
    const base = { id, name, level: sl.level, country, city, gender, owner, contract: 'standard' as const }

    if (country === 'IN') {
      const [lo, hi] = BAND_IN[sl.level]
      const ctc = Math.round((lo + sl.uPos * (hi - lo)) * femaleFactor / 1000) * 1000
      const basicPct = 0.4 + sl.uPart * 0.05 // 40–45% basic
      const daPct = 0.1 + sl.uPos * 0.04 // 10–14% DA → wages 50–59%
      return { ...base, role, currency: 'INR', annualPay: ctc, weeklyHours: 48, in: { basic: Math.round(ctc * basicPct), da: Math.round(ctc * daPct), retaining: 0 } }
    }

    const hours = sl.kind === 'minijob' ? 9 + Math.floor(sl.uPart * 2) : sl.uPart < 0.15 ? 30 : 40
    let annualPay: number
    if (sl.kind === 'nearMin') annualPay = Math.round((13.95 + sl.uPos * 0.6) * hours * 52)
    else if (sl.kind === 'minijob') annualPay = Math.round(Math.min(603, (13.95 + sl.uPos * 0.6) * hours * 52 / 12)) * 12
    else {
      const [lo, hi] = BAND_DE[sl.level]
      const sc = SCALE[country as 'DE' | 'ES' | 'NL']
      annualPay = Math.round(((lo + sl.uPos * (hi - lo)) * sc * femaleFactor * hours) / 40 / 100) * 100
    }
    const role2 = sl.kind === 'minijob' ? 'Office Assistant (Minijob)' : sl.kind === 'nearMin' ? ['Warehouse Associate', 'Support Associate', 'Office Assistant'][Math.floor(sl.uPos * 3)] : role
    const emp: Employee = { ...base, role: role2, currency: 'EUR', annualPay, weeklyHours: hours, contract: sl.kind === 'minijob' ? 'minijob' : 'standard' }
    if (country === 'ES') {
      const allows = sl.uPart > 0.5
      const prorated = allows && sl.uPos > 0.7
      emp.es = {
        paymentsPerYear: prorated ? 12 : 14,
        prorated,
        agreementAllowsProration: allows,
        agreement: allows ? 'Convenio Northwind Labs 2025 (allows prorrateo)' : 'Sector agreement (no prorrateo clause)',
      }
    }
    return emp
  })
}

/** Grid-search the gender skew so the entity's unadjusted gap lands closest to the public target. */
function calibrate(country: 'DE' | 'ES' | 'NL', slots: Slot[], noise: Record<string, number>) {
  let best = { s: 0, err: Infinity, emps: [] as Employee[] }
  for (let s = 0; s <= 1.5; s += 0.01) {
    const emps = build(country, slots, s, noise)
    const err = Math.abs((payGap(emps).gapPct ?? 0) - GAP_TARGETS[country])
    if (err < best.err) best = { s, err, emps }
  }
  return best
}

// ---------- Planted errors (applied after calibration, on chosen records) ----------
function plant(emps: Employee[], r: Rng): Planted[] {
  const planted: Planted[] = []
  const take = (pred: (e: Employee) => boolean, n: number, fn: (e: Employee) => string, ruleId: string) => {
    const pool = emps.filter((e) => pred(e) && !planted.some((p) => p.id === e.id))
    for (let i = 0; i < n && pool.length; i++) {
      const e = pool.splice(Math.floor(r() * pool.length), 1)[0]
      planted.push({ id: e.id, ruleId, note: fn(e) })
    }
  }
  // DE: hours raised but salary not updated → below €13.90/h
  take((e) => e.country === 'DE' && e.contract === 'standard' && e.level === 'L1', 5, (e) => {
    e.weeklyHours = 40
    e.annualPay = Math.round(between(r, 12.6, 13.8) * 40 * 52)
    return 'Hours raised to 40 but salary not updated: below €13.90/h'
  }, 'DE_MIN_WAGE')
  // DE: minijob paid above €603/month
  take((e) => e.country === 'DE' && e.contract === 'minijob', 3, (e) => {
    e.annualPay = Math.round(between(r, 620, 690)) * 12
    return 'Minijob monthly pay above €603 limit'
  }, 'DE_MINIJOB_LIMIT')
  // ES: 12 payments, no extras
  take((e) => e.country === 'ES', 4, (e) => {
    e.es = { ...e.es!, paymentsPerYear: 12, prorated: false }
    return 'Set up with 12 payments and no extra payments'
  }, 'ES_EXTRA_PAYMENTS')
  // ES: prorated without an agreement that allows it
  take((e) => e.country === 'ES' && !e.es!.agreementAllowsProration, 3, (e) => {
    e.es = { ...e.es!, paymentsPerYear: 12, prorated: true }
    return 'Extras prorated, but the collective agreement does not allow it'
  }, 'ES_PRORRATEO')
  // IN: basic + DA below 50% of CTC
  take((e) => e.country === 'IN', 5, (e) => {
    e.in = { basic: Math.round(e.annualPay * between(r, 0.3, 0.42)), da: 0, retaining: 0 }
    return 'Basic + DA below 50% of CTC'
  }, 'IN_WAGES_50')
  return planted
}

export interface Company {
  heroId: string // demo hero record (Lena Fischer, DE L4)
  name: string
  employees: Employee[]
  planted: Planted[]
  justifications: Justification[]
  calibration: Record<'DE' | 'ES' | 'NL', { target: number; actual: number; skew: number }>
}

export function generateCompany(seed = SEED): Company {
  const r = mulberry32(seed)
  const employees: Employee[] = []
  const calibration = {} as Company['calibration']
  for (const c of ['DE', 'ES', 'NL'] as const) {
    const slots = makeSlots(r, c, HEADCOUNT[c])
    const noise: Record<string, number> = {}
    for (const l of LEVELS) noise[`${c}:${l}`] = between(r, 0.975, 1.0)
    const best = calibrate(c, slots, noise)
    calibration[c] = { target: GAP_TARGETS[c], actual: Math.round((payGap(best.emps).gapPct ?? 0) * 10) / 10, skew: Math.round(best.s * 100) / 100 }
    employees.push(...best.emps)
  }
  const inSlots = makeSlots(r, 'IN', HEADCOUNT.IN)
  employees.push(...build('IN', inSlots, 0.5, Object.fromEntries(LEVELS.map((l) => [`IN:${l}`, 0.98]))))

  // Boundary records: exactly at the limit → must pass.
  const edgeDe = employees.find((e) => e.country === 'DE' && e.role === 'Warehouse Associate')
  if (edgeDe) { edgeDe.weeklyHours = 40; edgeDe.annualPay = 13.9 * 40 * 52 }
  const edgeMini = employees.find((e) => e.country === 'DE' && e.contract === 'minijob')
  if (edgeMini) { edgeMini.annualPay = 603 * 12; edgeMini.weeklyHours = 10 }
  const edgeIn = employees.find((e) => e.country === 'IN')
  if (edgeIn) edgeIn.in = { basic: edgeIn.annualPay * 0.4, da: edgeIn.annualPay * 0.1, retaining: 0 }

  // Demo hero: a fixed L4 record so the headline ticket (PC-1042) is stable across data changes.
  const hero = employees.find((e) => e.country === 'DE' && e.level === 'L4' && e.gender === 'F')!
  Object.assign(hero, { name: 'Lena Fischer', role: 'Senior Engineer', city: 'Berlin', annualPay: 72000, weeklyHours: 40, owner: 'Tom Becker (Manager)' })

  const protectedIds = new Set([edgeDe?.id, edgeMini?.id, edgeIn?.id, hero.id])
  const planted = plant(employees.filter((e) => !protectedIds.has(e.id)), r)

  // Some existing gaps already have a recorded objective justification.
  const justifications: Justification[] = [
    { categoryKey: 'NL:L6', reason: 'scope', note: 'One L6 role carries regional P&L for Benelux; documented scope difference.', date: '2026-09-14', by: 'Sanne Visser (HR Partner)' },
    { categoryKey: 'ES:L3', reason: 'tenure', note: 'Longer average tenure in the L3 sales cohort; tenure steps per company policy.', date: '2026-10-02', by: 'Carmen Ruiz (HR Partner)' },
  ]
  return { name: 'Northwind Labs', heroId: hero.id, employees, planted, justifications, calibration }
}
