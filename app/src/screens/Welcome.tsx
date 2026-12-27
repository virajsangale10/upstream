// First screen: one question, already answered. Change any field and the answer changes with it.
import { useState, type ReactNode } from 'react'
import { ArrowRight, CircleAlert, CircleCheck, CircleHelp, Upload } from 'lucide-react'
import LawUpload from '../components/LawUpload'
import { Card, DateField, inputCls, MonoChip, Outline, Shell, TextLink, TwoBars } from '../components/ui'
import { perUnit } from '../narrator/narrator'
import { checkPay, LAWS, LAWS_CHECKED, lawFor, minAnnual, nextRate, rateAt, type PayLaw } from '../rules/laws'
import { cn, exact, fmtDate, money } from '../lib'
import { useStore } from '../state/store'

const today = () => new Date().toISOString().slice(0, 10)
const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0

/** Numbers that show what the law of this country does: a rate change if one is coming, otherwise pay just under the minimum. */
function example(l: PayLaw) {
  if (!l.versions.length) return { pay: '1,200,000', hours: '48', date: today(), basic: '40' }
  const now = rateAt(l, today()) ?? l.versions[0]
  const next = nextRate(l, today())
  const hours = Math.min(l.maxHours ?? 99, next?.fullTime ?? now.fullTime ?? l.fullTime ?? (l.code === 'FR' ? 35 : 40))
  const low = minAnnual(l, now, hours)
  const yearly = next ? (low + minAnnual(l, next, hours)) / 2 : low * 0.97
  const step = yearly > 1e6 ? 1000 : 100
  return { pay: (Math.round(yearly / step) * step).toLocaleString('en-GB'), hours: String(hours), date: next?.from ?? today(), basic: '40' }
}

export default function Welcome() {
  const { go, setTour, myLaws } = useStore()
  const [code, setCode] = useState('GB')
  const law = lawFor(code) ?? LAWS[0]
  const [f, setF] = useState(() => example(law))
  const [uploading, setUploading] = useState(false)
  const pick = (l: PayLaw) => {
    setCode(l.code)
    setF(example(l))
  }
  return (
    <Shell>
      <div className="flex flex-col gap-2">
        <h1 className="display text-[32px] leading-[38px] sm:text-[40px] sm:leading-[46px]">Is this pay legal on the day it starts?</h1>
        <p className="max-w-[640px] text-ink-2">A raise can be fine today and illegal next month, because the minimum wage changed in between. Upstream checks the law on the start date. Pick a country and try it.</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <Card tour="try" className="flex flex-col gap-4 p-5 sm:p-6">
          <Field label="Country">
            <select value={code} onChange={(e) => pick(lawFor(e.target.value)!)} className={cn(inputCls, 'font-semibold')}>
              {myLaws.length > 0 && <optgroup label="My laws">{myLaws.map((l) => <option key={l.code} value={l.code}>{l.country}</option>)}</optgroup>}
              <optgroup label="20 countries">{LAWS.map((l) => <option key={l.code} value={l.code}>{l.country}</option>)}</optgroup>
            </select>
          </Field>
          <Field label={`Yearly pay before tax (${law.currency})`}>
            <input value={f.pay} onChange={(e) => setF({ ...f, pay: e.target.value })} inputMode="numeric" className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            {law.versions.length ? (
              <Field label="Hours a week"><input value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} inputMode="decimal" className={inputCls} /></Field>
            ) : (
              <Field label="Basic pay, %"><input value={f.basic} onChange={(e) => setF({ ...f, basic: e.target.value })} inputMode="numeric" className={inputCls} /></Field>
            )}
            <Field label="Start date"><DateField value={f.date} onChange={(date) => setF({ ...f, date })} label="Start date" /></Field>
          </div>
          <p className="text-[13px] leading-[18px] text-ink-2">These are example numbers. Type your own.</p>
          <Outline onClick={() => setUploading(true)}><Upload size={16} /> Use my own law (PDF or Word)</Outline>
        </Card>
        {law.versions.length ? <Answer law={law} f={f} onFix={(pay) => setF({ ...f, pay })} /> : <India law={law} f={f} />}
      </div>

      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-[18px] leading-6 font-semibold">See it work inside a company</h2>
          <p className="mt-1 text-[14px] leading-5 text-ink-2">330 made-up people in 4 countries. 5 pay changes are waiting, and 4 have a problem.</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
          <TextLink onClick={() => setTour(0)}>Show me around</TextLink>
          <Outline className="border-brand text-brand" onClick={() => go('todo')}>Open the company <ArrowRight size={16} /></Outline>
        </div>
      </Card>
      {uploading && <LawUpload onClose={() => setUploading(false)} onAdded={pick} />}
    </Shell>
  )
}

type Fields = ReturnType<typeof example>
const LOOK = {
  below: ['border-stop/20 bg-stop-bg', 'text-stop', CircleAlert],
  later: ['border-amber/25 bg-amber-bg', 'text-amber', CircleHelp],
  ok: ['border-brand/20 bg-brand-soft', 'text-brand', CircleCheck],
  unknown: ['border-line bg-chip', 'text-ink-2', CircleHelp],
} as const

function Answer({ law, f, onFix }: { law: PayLaw; f: Fields; onFix: (pay: string) => void }) {
  const pay = num(f.pay)
  const hours = num(f.hours)
  const a = checkPay(law, pay, hours, f.date, today())
  const unit = (n: number) => perUnit(n, law.currency, law.per)
  const year = (n: number) => money(Math.ceil(n), law.currency)
  const empty = !pay || !hours || !f.date
  const status = empty ? 'unknown' : a.status
  const [title, text] = empty
    ? ['Fill in the pay, hours and date', 'The answer shows up here.']
    : a.status === 'unknown'
      ? ['I do not have a rate for that date', `The first rate I have for ${law.country} starts on ${fmtDate(law.versions[0].from)}.`]
      : a.status === 'below'
        ? [`No. It is ${year(a.required! - pay)} a year too low`, `This pay works out to ${unit(a.actual!)}. On ${fmtDate(f.date)} the minimum is ${unit(a.rate!.rate)}.${a.fineToday ? ` It would be fine today, so a check against today's law would miss it.` : ''}`]
        : a.status === 'later'
          ? [`Yes, but only until ${fmtDate(a.next!.from)}`, `Then the minimum rises to ${unit(a.next!.rate)}, and this pay must go up to at least ${year(a.requiredNext!)} a year.`]
          : ['Yes. It is above the minimum', `This pay works out to ${unit(a.actual!)}. On ${fmtDate(f.date)} the minimum is ${unit(a.rate!.rate)}.${a.next ? ` It is still fine after the change on ${fmtDate(a.next.from)}.` : ''}`]
  const fix = status === 'below' ? a.required : status === 'later' ? a.requiredNext : undefined
  return (
    <Panel status={status} title={title} text={text}>
      {!empty && a.actual !== undefined && <TwoBars a={status === 'later' ? pay / a.requiredNext! * a.next!.rate : a.actual} b={status === 'later' ? a.next!.rate : a.rate!.rate} cur={law.currency} ok={status === 'ok'} />}
      {fix && (
        <button type="button" onClick={() => onFix(Math.ceil(fix).toLocaleString('en-GB'))} className="mt-4 rounded-xl border border-brand bg-brand px-5 py-2.5 text-[14px] leading-5 font-medium text-white hover:bg-[#004a44]">
          Change pay to {year(fix)}
        </button>
      )}
      {a.tooManyHours && <p className="mt-4 text-[14px] leading-5 font-medium text-stop">{hours} hours is over the {law.maxHours}-hour weekly limit in this law.</p>}
      <LawNote law={law} date={f.date} />
    </Panel>
  )
}

function India({ law, f }: { law: PayLaw; f: Fields }) {
  const pay = num(f.pay)
  const low = num(f.basic) < 50
  return (
    <Panel
      status={low ? 'later' : 'ok'}
      title={low ? 'Basic pay is under half of total pay' : 'Basic pay is at least half of total pay'}
      text={
        low
          ? `India counts at least 50% of total pay for things like end-of-service pay and overtime. So those are worked out on ${money(pay / 2, 'INR')} a year, not ${money((pay * num(f.basic)) / 100, 'INR')}.`
          : 'Nothing extra is added for things like end-of-service pay and overtime.'
      }
    >
      <LawNote law={law} date={f.date} />
    </Panel>
  )
}

function Panel({ status, title, text, children }: { status: keyof typeof LOOK; title: string; text: string; children: ReactNode }) {
  const [box, tone, Icon] = LOOK[status]
  return (
    <section aria-live="polite" className={cn('rounded-xl border p-5 sm:p-6', box)}>
      <h2 className="display flex gap-3 text-[28px] leading-[34px]"><Icon size={24} className={cn('mt-1 shrink-0', tone)} /> {title}</h2>
      <p className="mt-2">{text}</p>
      {children}
    </section>
  )
}

const LawNote = ({ law, date }: { law: PayLaw; date: string }) => (
  <div className="mt-5 flex flex-col gap-2 border-t border-ink/10 pt-4 text-[14px] leading-5">
    {law.versions.length > 0 && (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {law.versions.map((v, i) => (
          <span key={v.from} className={cn('flex items-center gap-2', v === rateAt(law, date) ? 'font-semibold' : 'text-ink-2')}>
            {i > 0 && <ArrowRight size={14} />} {exact(v.rate, law.currency)} from {fmtDate(v.from)}
          </span>
        ))}
      </p>
    )}
    <p className="text-ink-2">For: {law.who}.{law.watch ? ` ${law.watch}` : ''}</p>
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <MonoChip>{law.law}</MonoChip>
      {law.sourceUrl && <a href={law.sourceUrl} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">Source: {law.sourceName}</a>}
      {!law.custom && <span className="text-[13px] text-ink-2">Checked {fmtDate(LAWS_CHECKED)}</span>}
    </p>
  </div>
)

const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="flex flex-col gap-1.5 text-[14px] leading-5 font-medium">{label}{children}</label>
