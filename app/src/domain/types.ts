export type Country = 'DE' | 'ES' | 'NL' | 'IN'
export type Gender = 'F' | 'M' | 'X' // X = not recorded / non-binary: excluded from gap maths, counted in coverage
export type Level = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6'
export const LEVELS: Level[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6']
export const EU_COUNTRIES: Country[] = ['DE', 'ES', 'NL']

export interface SpainSetup {
  paymentsPerYear: 12 | 14
  prorated: boolean // extras spread over 12 months (prorrateo)
  agreementAllowsProration: boolean // from the collective agreement (convenio colectivo)
  agreement: string
}

export interface IndiaStructure {
  // annual amounts in INR; CTC = Employee.annualPay
  basic: number
  da: number // dearness allowance
  retaining: number // retaining allowance
}

export interface Employee {
  id: string
  name: string
  role: string
  level: Level
  country: Country
  city: string
  gender: Gender
  currency: 'EUR' | 'INR'
  annualPay: number // gross annual pay (EUR) or CTC (INR)
  weeklyHours: number
  contract: 'standard' | 'minijob'
  owner: string // input owner (manager / HR partner)
  es?: SpainSetup
  in?: IndiaStructure
}

export type ChangeKind = 'raise' | 'offer' | 'new_hire'

export interface PayChange {
  kind: ChangeKind
  /** For a raise: the existing employee. For offer/new hire: the candidate record (id may be new). */
  employee: Employee
  newAnnualPay: number
  effectiveDate: string // ISO yyyy-mm-dd
  enteredBy: string
}

export type Severity = 'block' | 'warning' | 'info' | 'pass'

/** Structured output of a rule. Text is produced by a Narrator, never by the engine. */
export interface Finding {
  ruleId: string
  severity: Severity
  facts: Record<string, number | string | boolean | null>
  needsJustification?: boolean
}

export interface Justification {
  categoryKey: string // e.g. "DE:L4"
  reason: 'performance' | 'market' | 'scope' | 'tenure'
  note: string
  date: string
  by: string
}
