import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { generateCompany } from '../data/generate'
import { buildScenarios } from '../data/scenarios'
import type { Employee, Finding, Justification, PayChange } from '../domain/types'
import { checkPayChange } from '../engine/checks'
import { setMyLaws, type PayLaw } from '../rules/laws'
import { openProblems, populationBefore } from '../engine/resolve'

export type Screen = 'welcome' | 'todo' | 'new' | 'check' | 'radar' | 'readiness' | 'rules' | 'explain' | 'about' | 'guide'

export interface ActivityItem {
  who: string
  text: string
  at: string // display time
}

export interface Ticket {
  id: string // e.g. PC-1042
  change: PayChange
  original: PayChange // as entered, so any fix can be put back
  status: 'open' | 'approved' | 'sent_back'
  justification: Justification | null
  accepted: string[] // warning rule ids a person chose to go ahead with
  activity: ActivityItem[]
  sentBackMessage?: string
  decidedFindings?: Finding[] // what the checks said when it was approved
}

interface Data {
  employees: Employee[]
  justifications: Justification[]
  tickets: Ticket[]
  /** Laws the person added from their own document. */
  myLaws: PayLaw[]
}

interface Store extends Data {
  companyName: string
  currentId: string
  screen: Screen
  /** "Show details" switch: opens every details section in the app. */
  detailed: boolean
  setDetailed: (b: boolean) => void
  toast: { text: string; undo: boolean } | null
  undo: () => void
  /** Guided tour step, or null when it is closed. */
  tour: number | null
  setTour: (n: number | null) => void
  closeToast: () => void
  go: (s: Screen) => void
  open: (id: string) => void
  newTicket: (change: PayChange, source?: string) => void
  bulkTickets: (changes: PayChange[], source: string) => void
  /** Change the pay change itself. Clears reasons, because they were given for other numbers. */
  editChange: (id: string, change: PayChange, note: string) => void
  updateTicket: (id: string, patch: Partial<Ticket>) => void
  addActivity: (id: string, ...items: ActivityItem[]) => void
  approve: (t: Ticket) => void
  sendBack: (t: Ticket, message: string) => void
  reopen: (t: Ticket) => void
  addJustification: (j: Justification) => void
  addLaw: (l: PayLaw) => void
  removeLaw: (code: string) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)
const KEY = 'upstream.v5'
const SCREENS: Screen[] = ['welcome', 'todo', 'new', 'check', 'radar', 'readiness', 'rules', 'explain', 'about', 'guide']
export const nowLabel = () => `Today, ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
export const ownerName = (owner: string) => owner.replace(/\s*\(.*\)$/, '')
export const firstName = (owner: string) => ownerName(owner).split(' ')[0]

type Saved = Data & { detailed: boolean }
function load(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return s && Array.isArray(s.tickets) && s.tickets.length && Array.isArray(s.employees) && Array.isArray(s.justifications) ? s : null
  } catch {
    return null
  }
}

const route = (): { screen: Screen; id: string | null } => {
  const [s, id] = location.hash.replace(/^#\//, '').split('/')
  return { screen: SCREENS.find((x) => x === s) ?? 'welcome', id: id || null }
}

const makeTicket = (n: number, change: PayChange, activity: ActivityItem[]): Ticket => ({ id: `PC-${1042 + n}`, change, original: change, status: 'open', justification: null, accepted: [], activity })

function seed(): Data {
  const company = generateCompany()
  const sc = buildScenarios(company)
  const hero = company.employees.find((e) => e.id === company.heroId)!
  // A small, varied demo queue: a 2027 minimum-wage trap, a pay-gap raise, a fine raise, and two records with planted errors.
  const planted = (country: string) => company.employees.find((e) => e.country === country && company.planted.some((p) => p.id === e.id))!
  const changes: PayChange[] = [
    sc.find((s) => s.id === 'S-D1')!.change,
    { kind: 'raise', employee: hero, newAnnualPay: 84000, effectiveDate: '2027-01-01', enteredBy: hero.owner },
    sc.find((s) => s.id === 'S-N1')!.change,
    ...['FR', 'IN'].map((c) => {
      const e = planted(c)
      return { kind: 'raise' as const, employee: e, newAnnualPay: Math.round(e.annualPay * (c === 'FR' ? 1.01 : 1.04)), effectiveDate: '2026-12-01', enteredBy: e.owner }
    }),
  ]
  return {
    employees: company.employees,
    justifications: company.justifications,
    myLaws: [],
    tickets: changes.map((c, i) => makeTicket(i, c, [{ who: ownerName(c.enteredBy), text: `entered a raise for ${c.employee.name}`, at: 'Today, 09:14' }])),
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(load)
  const [data, setData] = useState<Data>(() => (saved ? { employees: saved.employees, justifications: saved.justifications, tickets: saved.tickets, myLaws: saved.myLaws ?? [] } : seed()))
  setMyLaws(data.myLaws) // the checks look laws up by country code
  const [detailed, setDetailed] = useState(saved?.detailed ?? false)
  const [loc, setLoc] = useState(route)
  const [tour, setTour] = useState<number | null>(null)
  const [toast, setToast] = useState<Store['toast']>(null)
  const before = useRef<Data | null>(null)

  useEffect(() => {
    const on = () => {
      setLoc(route())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...data, detailed }))
    } catch {
      /* private mode: the demo still works, it just isn't saved */
    }
  }, [data, detailed])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 9000)
    return () => clearTimeout(id)
  }, [toast])

  const nav = (path: string) => {
    location.hash = `/${path}`
    setLoc(route())
    window.scrollTo(0, 0)
  }
  /** Edits that aren't undoable drop the undo, so it can never wipe newer work. */
  const quiet = (fn: (d: Data) => Data) => {
    before.current = null
    setToast(null)
    setData(fn)
  }
  /** Any change the person should be able to take back. */
  const act = (text: string, fn: (d: Data) => Data) => {
    before.current = data
    setData(fn)
    setToast({ text, undo: true })
  }
  const patch = (d: Data, id: string, fn: (t: Ticket) => Ticket): Data => ({ ...d, tickets: d.tickets.map((t) => (t.id === id ? fn(t) : t)) })
  const log = (t: Ticket, text: string): ActivityItem[] => [...t.activity, { who: 'You', text, at: nowLabel() }]

  const value: Store = {
    ...data,
    companyName: 'Northwind Labs',
    currentId: loc.id ?? data.tickets[0].id,
    screen: loc.screen,
    detailed,
    setDetailed,
    tour,
    setTour,
    toast,
    closeToast: () => setToast(null),
    undo: () => {
      if (before.current) setData(before.current)
      before.current = null
      setToast(null)
    },
    go: nav,
    open: (id) => nav(`check/${id}`),
    newTicket: (change, source = 'You') => {
      const t = makeTicket(data.tickets.length, change, [{ who: source, text: `entered ${change.kind === 'raise' ? 'a pay change' : 'an offer'} for ${change.employee.name}`, at: nowLabel() }])
      quiet((d) => ({ ...d, tickets: [...d.tickets, t] }))
      nav(`check/${t.id}`)
    },
    bulkTickets: (changes, source) => {
      nav('todo')
      act(`${changes.length} pay change${changes.length === 1 ? '' : 's'} added to your list`, (d) => ({
        ...d,
        tickets: [...d.tickets, ...changes.map((c, i) => makeTicket(d.tickets.length + i, c, [{ who: source, text: `created a pay change for ${c.employee.name}`, at: nowLabel() }]))],
      }))
    },
    editChange: (id, change, note) => act(note[0].toUpperCase() + note.slice(1), (d) => patch(d, id, (t) => ({ ...t, change, justification: null, accepted: [], activity: log(t, note) }))),
    updateTicket: (id, p) => quiet((d) => patch(d, id, (t) => ({ ...t, ...p }))),
    addActivity: (id, ...items) => quiet((d) => patch(d, id, (t) => ({ ...t, activity: [...t.activity, ...items] }))),
    approve: (t) => {
      const e = { ...t.change.employee, annualPay: t.change.newAnnualPay }
      const decidedFindings = checkPayChange(t.change, populationBefore(t.change, data.employees))
      const how = t.justification ? 'approved it with a written reason (saved as evidence)' : t.accepted.length ? 'approved it, with the risk noted' : 'approved it. All checks passed'
      act(`Approved: ${e.name}`, (d) => ({
        ...patch(d, t.id, (x) => ({ ...x, status: 'approved', decidedFindings, activity: log(x, how) })),
        employees: d.employees.some((x) => x.id === e.id) ? d.employees.map((x) => (x.id === e.id ? e : x)) : [...d.employees, e],
        justifications: t.justification ? [...d.justifications, t.justification] : d.justifications,
      }))
    },
    sendBack: (t, message) => {
      const to = firstName(t.change.enteredBy)
      act(`Sent back to ${to} (demo: no email is sent)`, (d) => patch(d, t.id, (x) => ({ ...x, status: 'sent_back', sentBackMessage: message, activity: log(x, `sent it back to ${to} with the fix`) })))
    },
    reopen: (t) => act('Reopened', (d) => patch(d, t.id, (x) => ({ ...x, status: 'open', sentBackMessage: undefined, activity: log(x, 'reopened it') }))),
    addJustification: (j) => act('Reason saved as evidence', (d) => ({ ...d, justifications: [...d.justifications, j] })),
    addLaw: (l) => quiet((d) => ({ ...d, myLaws: [l, ...d.myLaws.filter((x) => x.code !== l.code)] })),
    removeLaw: (code) => quiet((d) => ({ ...d, myLaws: d.myLaws.filter((x) => x.code !== code) })),
    reset: () => {
      before.current = null
      setData((d) => ({ ...seed(), myLaws: d.myLaws }))
      nav('todo')
      setToast({ text: 'Demo is back at the start', undo: false })
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

/** Checks for one pay change: live until approved, then frozen as they were on approval. */
export const ticketFindings = (t: Ticket, employees: Employee[]) => t.decidedFindings ?? checkPayChange(t.change, populationBefore(t.change, employees))

/** The five buckets on the To do page. */
export type Group = 'fix' | 'decide' | 'ready' | 'waiting' | 'done'
export const GROUP_ORDER: Group[] = ['fix', 'decide', 'ready', 'waiting', 'done']
export function groupOf(t: Ticket, employees: Employee[]): Group {
  if (t.status === 'approved') return 'done'
  if (t.status === 'sent_back') return 'waiting'
  const open = openProblems(ticketFindings(t, employees), { justified: !!t.justification, accepted: t.accepted })
  return open.some((f) => f.severity === 'block') ? 'fix' : open.length ? 'decide' : 'ready'
}
