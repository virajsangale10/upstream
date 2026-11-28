import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { generateCompany } from '../data/generate'
import { buildScenarios } from '../data/scenarios'
import type { Employee, Justification, PayChange } from '../domain/types'

export type Screen = 'welcome' | 'check' | 'radar' | 'readiness' | 'rules'

export interface ActivityItem {
  kind: 'entered' | 'checks' | 'comment' | 'assistant' | 'decision'
  who: string
  text: string
  at: string // display time
}

export interface Ticket {
  id: string // e.g. PC-1042
  change: PayChange
  status: 'open' | 'approved' | 'sent_back'
  justification: Justification | null
  activity: ActivityItem[]
  sentBackMessage?: string
}

interface Store {
  companyName: string
  employees: Employee[]
  justifications: Justification[]
  tickets: Ticket[]
  currentId: string
  screen: Screen
  go: (s: Screen) => void
  open: (id: string) => void
  newTicket: (e: Employee, newAnnualPay: number, effectiveDate?: string, source?: string) => void
  updateTicket: (id: string, patch: Partial<Ticket>) => void
  addActivity: (id: string, item: ActivityItem) => void
  approve: (t: Ticket) => void
  sendBack: (t: Ticket, message: string) => void
}

const Ctx = createContext<Store | null>(null)
const SCREENS: Screen[] = ['welcome', 'check', 'radar', 'readiness', 'rules']
const fromHash = (): Screen => SCREENS.find((s) => location.hash === `#/${s}`) ?? 'welcome'
const nowLabel = () => `Today, ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
const ownerName = (owner: string) => owner.replace(/\s*\(.*\)$/, '')

function seedTickets(employees: Employee[], heroId: string, scenarioChanges: PayChange[]): Ticket[] {
  const hero = employees.find((e) => e.id === heroId)!
  const changes: PayChange[] = [
    { kind: 'raise', employee: hero, newAnnualPay: 84000, effectiveDate: '2027-01-01', enteredBy: hero.owner },
    ...scenarioChanges,
  ]
  return changes.map((change, i) => ({
    id: `PC-${1042 + i}`,
    change,
    status: 'open',
    justification: null,
    activity: [
      { kind: 'entered', who: 'Entered via Personio', text: `${ownerName(change.enteredBy)} submitted a raise for ${change.employee.name}`, at: 'Today, 09:14' },
      ...(i === 0 ? [{ kind: 'comment' as const, who: 'Meera Shah', text: 'what would keep L4 under 5%?', at: 'Today, 09:18' }] : []),
    ],
  }))
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const company = useMemo(() => generateCompany(), [])
  const [employees, setEmployees] = useState(company.employees)
  const [justifications, setJustifications] = useState(company.justifications)
  const [tickets, setTickets] = useState<Ticket[]>(() => {
    const sc = buildScenarios(company)
    // A small, varied demo queue: a 2027 minimum-wage trap, a neutral raise, and records with planted errors.
    const planted = (rule: string) => company.employees.find((e) => e.id === company.planted.find((p) => p.ruleId === rule)?.id)!
    const extra: PayChange[] = [
      sc.find((s) => s.id === 'S-D1')!.change,
      sc.find((s) => s.id === 'S-N1')!.change,
      ...['ES_EXTRA_PAYMENTS', 'IN_WAGES_50'].map((r) => {
        const e = planted(r)
        return { kind: 'raise' as const, employee: e, newAnnualPay: Math.round(e.annualPay * 1.04), effectiveDate: '2026-12-01', enteredBy: e.owner }
      }),
    ]
    return seedTickets(company.employees, company.heroId, extra)
  })
  const [currentId, setCurrentId] = useState('PC-1042')
  const [screen, setScreen] = useState<Screen>(fromHash)

  useEffect(() => {
    const on = () => setScreen(fromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (s: Screen) => {
    location.hash = `/${s}`
    setScreen(s)
    window.scrollTo(0, 0)
  }
  const updateTicket = (id: string, patch: Partial<Ticket>) => setTickets((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  const addActivity = (id: string, item: ActivityItem) => setTickets((ts) => ts.map((t) => (t.id === id ? { ...t, activity: [...t.activity, item] } : t)))

  const value: Store = {
    companyName: company.name,
    employees,
    justifications,
    tickets,
    currentId,
    screen,
    go,
    open: (id) => {
      setCurrentId(id)
      go('check')
    },
    newTicket: (e, newAnnualPay, effectiveDate = '2026-12-01', source = 'Entered in Upstream') => {
      const id = `PC-${1042 + tickets.length}`
      setTickets((ts) => [
        ...ts,
        {
          id,
          change: { kind: 'raise', employee: e, newAnnualPay, effectiveDate, enteredBy: 'You (Payroll)' },
          status: 'open',
          justification: null,
          activity: [{ kind: 'entered', who: source, text: `pay change for ${e.name}`, at: nowLabel() }],
        },
      ])
      setCurrentId(id)
      go('check')
    },
    updateTicket,
    addActivity,
    approve: (t) => {
      const e = t.change.employee
      setEmployees((xs) => (xs.some((x) => x.id === e.id) ? xs.map((x) => (x.id === e.id ? { ...x, annualPay: t.change.newAnnualPay } : x)) : [...xs, { ...e, annualPay: t.change.newAnnualPay }]))
      if (t.justification) setJustifications((xs) => [...xs, t.justification!])
      setTickets((ts) =>
        ts.map((x) =>
          x.id === t.id
            ? { ...x, status: 'approved', activity: [...x.activity, { kind: 'decision', who: 'Approved', text: t.justification ? `with justification (${t.justification.reason}), stored as Art. 7 evidence` : 'all checks passed', at: nowLabel() }] }
            : x,
        ),
      )
    },
    sendBack: (t, message) =>
      setTickets((ts) =>
        ts.map((x) =>
          x.id === t.id
            ? { ...x, status: 'sent_back', sentBackMessage: message, activity: [...x.activity, { kind: 'decision', who: `Sent back to ${ownerName(t.change.enteredBy).split(' ')[0]}`, text: 'with the fix inline', at: nowLabel() }] }
            : x,
        ),
      ),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
