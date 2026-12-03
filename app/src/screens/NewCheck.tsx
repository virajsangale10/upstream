// Check a pay change. Figma: 13:1039 (raise) and 13:1184 (new hire or offer).
import { useMemo, useState, type ReactNode } from 'react'
import { CircleCheck, Search } from 'lucide-react'
import { LEVELS, type Country, type Employee, type Gender, type Level, type PayChange } from '../domain/types'
import { checkPayChange, isError } from '../engine/checks'
import { openProblems, populationBefore } from '../engine/resolve'
import { narrator } from '../narrator/narrator'
import { cn, COUNTRY_NAME, levelName, money } from '../lib'
import { useStore, type Group } from '../state/store'
import { Card, DateField, inputCls, More, PageHeader, Primary, Shell, Status, Tabs, TextLink, TONE } from '../components/ui'

const COUNTRIES: Country[] = ['DE', 'ES', 'NL', 'IN']
const CHECK_NAME: Record<string, string> = {
  EU_PTD_ART10: 'Pay gap',
  DE_MIN_WAGE: 'Minimum wage',
  DE_MIN_WAGE_NEXT: 'Next minimum wage',
  DE_MINIJOB_LIMIT: 'Minijob limit',
  ES_EXTRA_PAYMENTS: 'Extra payments',
  ES_PRORRATEO: 'Extra payments',
  IN_WAGES_50: 'Basic pay share',
  IN_PF_CEILING: 'Pension fund',
  INT_RAISE_BAND: 'Company policy',
}
const toNum = (s: string) => Math.round(Number(s.replace(/[^\d.]/g, ''))) || 0

export default function NewCheck() {
  const { employees, newTicket, go } = useStore()
  const [tab, setTab] = useState<'raise' | 'offer'>('raise')
  const [start, setStart] = useState('2027-01-01')
  const [by, setBy] = useState('')
  // raise
  const [q, setQ] = useState('')
  const [who, setWho] = useState<Employee | null>(null)
  const [pay, setPay] = useState('')
  // offer
  const [f, setF] = useState({ name: '', country: 'DE' as Country, level: 'L4' as Level, role: '', hours: '40', pay: '', gender: 'X' as Gender, payments: '14', basic: '50' })
  const set = (k: keyof typeof f) => (ev: { target: { value: string } }) => setF({ ...f, [k]: ev.target.value })

  const hits = q.trim().length > 1 ? employees.filter((e) => `${e.name} ${e.role} ${COUNTRY_NAME[e.country]}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : []
  const enteredBy = by.trim() || 'You'

  const { change, missing } = useMemo((): { change: PayChange | null; missing: string } => {
    if (tab === 'raise') {
      if (!who) return { change: null, missing: 'Pick a person first.' }
      if (!toNum(pay)) return { change: null, missing: 'Enter the new yearly pay.' }
      if (!start) return { change: null, missing: 'Pick a start date.' }
      return { change: { kind: 'raise', employee: who, newAnnualPay: toNum(pay), effectiveDate: start, enteredBy }, missing: '' }
    }
    const n = toNum(f.pay)
    const hours = Number(f.hours)
    if (!f.name.trim()) return { change: null, missing: 'Enter a name.' }
    if (!f.role.trim()) return { change: null, missing: 'Enter a job title.' }
    if (!(hours > 0 && hours <= 80)) return { change: null, missing: 'Enter weekly hours between 1 and 80.' }
    if (!n) return { change: null, missing: 'Enter the yearly pay.' }
    if (!start) return { change: null, missing: 'Pick a start date.' }
    const employee: Employee = {
      id: `offer-${f.name.trim().toLowerCase().replace(/\W+/g, '-')}-${employees.length}`,
      name: f.name.trim(),
      role: f.role.trim(),
      level: f.level,
      country: f.country,
      city: COUNTRY_NAME[f.country],
      gender: f.gender,
      currency: f.country === 'IN' ? 'INR' : 'EUR',
      annualPay: 0,
      weeklyHours: hours,
      contract: 'standard',
      owner: enteredBy,
      ...(f.country === 'ES' ? { es: { paymentsPerYear: f.payments === '14' ? (14 as const) : (12 as const), prorated: false, agreementAllowsProration: false, agreement: 'not entered' } } : {}),
      ...(f.country === 'IN' ? { in: { basic: Math.round((n * (Number(f.basic) || 0)) / 100), da: 0, retaining: 0 } } : {}),
    }
    return { change: { kind: 'offer', employee, newAnnualPay: n, effectiveDate: start, enteredBy }, missing: '' }
  }, [tab, who, pay, start, enteredBy, f, employees.length])

  const findings = useMemo(() => (change ? checkPayChange(change, populationBefore(change, employees)) : []), [change, employees])
  const open = openProblems(findings, { justified: false, accepted: [] })
  const v = change ? narrator.verdict(open, change) : null
  const g: Group = open.some((x) => x.severity === 'block') ? 'fix' : open.length ? 'decide' : 'ready'
  const ToneIcon = TONE[g].Icon

  return (
    <Shell>
      <PageHeader title="Check a pay change" sub="We check it while you type. Nothing is saved until you press Save." />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <form
          className="flex flex-col gap-6"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (change) newTicket(change)
          }}
        >
          <Tabs
            full
            value={tab}
            onChange={setTab}
            options={[
              ['raise', 'Raise'],
              ['offer', 'New hire or offer'],
            ]}
          />

          {tab === 'raise' ? (
            <>
              <Step title="1. Who?">
                <label className="relative block">
                  <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
                  <input value={q} onChange={(ev) => { setQ(ev.target.value); setWho(null) }} placeholder="Type a name" aria-label="Type a name" className={cn(inputCls, 'pl-9')} />
                </label>
                {who ? (
                  <p className="mt-3 flex items-start gap-2.5 rounded-lg border border-brand/20 bg-brand-soft px-3 py-2.5 text-[14px] leading-5">
                    <CircleCheck size={17} className="mt-px shrink-0 text-brand" />
                    <span>
                      <b className="font-semibold">{who.name}</b>, {who.role}, {who.city}. Now {money(who.annualPay, who.currency)}
                    </span>
                  </p>
                ) : (
                  hits.length > 0 && (
                    <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line">
                      {hits.map((e) => (
                        <li key={e.id}>
                          <button type="button" onClick={() => { setWho(e); setQ(e.name); if (!pay) setPay(money(Math.round((e.annualPay * 1.05) / 100) * 100, e.currency)) }} className="w-full px-4 py-2 text-left text-[14px] hover:bg-brand-soft">
                            <b className="font-semibold">{e.name}</b>, {e.role}, {COUNTRY_NAME[e.country]}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                )}
                {!who && q.trim().length > 1 && !hits.length && <p className="mt-2 text-[14px] text-ink-2">No one by that name.</p>}
              </Step>
              <Step title="2. New yearly pay">
                <input value={pay} onChange={(ev) => setPay(ev.target.value)} inputMode="numeric" aria-label="New yearly pay" placeholder="€" className={inputCls} />
                <div className="mt-3 flex gap-2">
                  {[2, 5, 10].map((p) => (
                    <button key={p} type="button" disabled={!who} onClick={() => who && setPay(money(Math.round(who.annualPay * (1 + p / 100)), who.currency))} className="rounded-full border border-line bg-white px-3 py-1 text-[13px] leading-[18px] font-medium text-ink-2 hover:border-brand disabled:opacity-50">
                      +{p}%
                    </button>
                  ))}
                </div>
              </Step>
              <Step title="3. When does it start?">
                <DateField value={start} onChange={setStart} label="Start date" />
              </Step>
            </>
          ) : (
            <Card className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
              <Field label="Name" wide><input className={inputCls} placeholder="Full name" value={f.name} onChange={set('name')} /></Field>
              <Field label="Country">
                <select className={inputCls} value={f.country} onChange={set('country')}>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_NAME[c]}</option>)}</select>
              </Field>
              <Field label="Level">
                <select className={inputCls} value={f.level} onChange={set('level')}>{LEVELS.map((l) => <option key={l} value={l}>{levelName(l).replace('l', 'L')}</option>)}</select>
              </Field>
              <Field label="Job title" wide><input className={inputCls} placeholder="For example: Senior Engineer" value={f.role} onChange={set('role')} /></Field>
              <Field label="Weekly hours"><input className={inputCls} inputMode="decimal" value={f.hours} onChange={set('hours')} /></Field>
              <Field label="Yearly pay"><input className={inputCls} inputMode="numeric" placeholder={f.country === 'IN' ? '₹' : '€'} value={f.pay} onChange={set('pay')} /></Field>
              {f.country === 'ES' && (
                <Field label="Payments a year">
                  <select className={inputCls} value={f.payments} onChange={set('payments')}><option value="14">14</option><option value="12">12, no extra payments</option></select>
                </Field>
              )}
              {f.country === 'IN' && <Field label="Basic pay, % of total"><input className={inputCls} inputMode="numeric" value={f.basic} onChange={set('basic')} /></Field>}
              <Field label="Start date"><DateField value={start} onChange={setStart} label="Start date" /></Field>
              <Field label="Gender (optional)" wide help="Only used for the group average. You can leave this blank.">
                <select className={inputCls} value={f.gender} onChange={set('gender')}><option value="X">Leave blank</option><option value="F">Woman</option><option value="M">Man</option></select>
              </Field>
            </Card>
          )}

          <Card className="overflow-hidden">
            <More title="More options: entered by">
              <input className={inputCls} placeholder="You" aria-label="Entered by" value={by} onChange={(ev) => setBy(ev.target.value)} />
            </More>
          </Card>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Primary type="submit" disabled={!change}>Save and continue</Primary>
            <TextLink className="text-ink-2" onClick={() => go('todo')}>Cancel</TextLink>
            {missing && <span className="text-[14px] text-ink-2">{missing}</span>}
          </div>
        </form>

        <Card className="p-6 lg:sticky lg:top-24">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold">Live result</h2>
            {change && <Status g={g} />}
          </div>
          {v && change ? (
            <div aria-live="polite">
              <div className={cn('rounded-xl border p-4', TONE[g].bg, g === 'fix' ? 'border-stop/20' : g === 'decide' ? 'border-amber/25' : 'border-brand/20')}>
                <p className="display flex gap-2.5 text-[24px] leading-[28px] text-ink">
                  <ToneIcon size={19} className={cn('mt-1 shrink-0', TONE[g].text)} /> {v.title}
                </p>
                <p className="mt-2 text-[14px] leading-5 text-ink">
                  {g === 'ready' ? v.text : g === 'fix' ? 'You can save it now and pick a fix on the next page.' : 'You can still go ahead. You will pick an option on the next page.'}
                </p>
              </div>
              <ul className="mt-4 flex flex-col gap-2.5 text-[14px] leading-5">
                {findings.map((x, i) => {
                  const bad = isError(x)
                  const t = TONE[x.severity === 'block' ? 'fix' : bad ? 'decide' : 'ready']
                  return (
                    <li key={i} className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2"><t.Icon size={16} className={t.text} /> {CHECK_NAME[x.ruleId] ?? x.ruleId}</span>
                      <span className={cn('text-[13px] font-medium', bad ? t.text : x.severity === 'info' ? 'text-ink-2' : 'text-brand')}>{bad ? t.label : x.severity === 'info' ? 'For info' : 'Passed'}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : (
            <p className="text-ink-2">{missing} The result shows up here.</p>
          )}
        </Card>
      </div>
    </Shell>
  )
}

const Step = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card className="p-6">
    <h2 className="mb-3 font-semibold">{title}</h2>
    {children}
  </Card>
)
const Field = ({ label, children, wide, help }: { label: string; children: ReactNode; wide?: boolean; help?: string }) => (
  <label className={cn('flex flex-col gap-1.5 text-[14px] leading-5 font-medium text-ink', wide && 'sm:col-span-2')}>
    {label}
    {children}
    {help && <span className="text-[13px] leading-[18px] font-normal text-ink-2">{help}</span>}
  </label>
)
