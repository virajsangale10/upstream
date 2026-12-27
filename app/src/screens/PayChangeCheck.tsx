// One pay change. Figma: 13:218 decide, 13:401 reason, 13:633 must fix, 13:794 ready, 13:905 approved, 13:1918 send back, 13:2006 waiting.
import { useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Info } from 'lucide-react'
import type { Finding } from '../domain/types'
import { isError } from '../engine/checks'
import { categoryKey, payGap, withChange } from '../engine/gap'
import { fixesFor, openProblems, populationBefore, REMEDY, remedyFor } from '../engine/resolve'
import { groupName, narrator } from '../narrator/narrator'
import { lawFor, rateAt } from '../rules/laws'
import { AS_OF } from '../rules/packs'
import { cn, countryName, exact, fmtDate, inCountry, levelName, money } from '../lib'
import { firstName, groupOf, GROUP_ORDER, nowLabel, ownerName, ticketFindings, useStore, type Group, type Ticket } from '../state/store'
import { Card, DateField, inputCls, Modal, MonoChip, More, MoreGroup, Outline, Primary, Shell, TextLink, TONE, TwoBars } from '../components/ui'
import ReasonForm from '../components/ReasonForm'

export default function PayChangeCheck() {
  const s = useStore()
  const { tickets, currentId, employees, detailed, open: openTicket, go } = s
  const t = tickets.find((x) => x.id === currentId)
  const [sending, setSending] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [q, setQ] = useState<{ ask: string; answer: string } | null>(null)
  const population = useMemo(() => (t ? populationBefore(t.change, employees) : []), [t, employees])
  // The pager keeps the order things arrived in (by how serious they were), so it doesn't jump when you fix one.
  const order = useMemo(() => {
    const rank = (x: Ticket) => GROUP_ORDER.indexOf(groupOf({ ...x, change: x.original, status: 'open', justification: null, accepted: [], decidedFindings: undefined }, population))
    return [...tickets].sort((a, b) => rank(a) - rank(b))
  }, [tickets, population])

  if (!t)
    return (
      <Shell narrow>
        <h1 className="display text-[32px] leading-[38px]">We can't find this pay change</h1>
        <p className="text-ink-2">It may have been undone or reset.</p>
        <div>
          <Primary onClick={() => go('todo')}>Back to To do</Primary>
        </div>
      </Shell>
    )

  const { change, original } = t
  const e = change.employee
  const raise = change.kind === 'raise'
  const findings = ticketFindings(t, employees)
  const open = openProblems(findings, { justified: !!t.justification, accepted: t.accepted })
  const g = groupOf(t, employees)
  const owner = firstName(change.enteredBy)
  const mine = owner === 'You'
  const passed = findings.filter((f) => !isError(f)).length
  const gap = findings.find((f) => f.ruleId === 'EU_PTD_ART10')
  const hasGap = !!gap && !gap.facts.insufficientData && !gap.facts.smallOffice
  const pos = order.findIndex((x) => x.id === t.id)
  const next = order.find((x) => x.id !== t.id && ['fix', 'decide', 'ready'].includes(groupOf(x, employees)))
  const edits = describeEdits(t)
  const gapFix = gap?.needsJustification ? (fixesFor(gap, change, population)[0] ?? null) : null
  const ask = (text: string) => setQ({ ask: text, answer: narrator.answer(text, { change, findings, open, gapFix }) })

  const title = (
    <>
      {raise ? (change.newAnnualPay === e.annualPay ? 'Pay review for ' : change.newAnnualPay < e.annualPay ? 'Pay cut for ' : 'Raise for ') : 'Offer for '}
      <span className="italic">{e.name}</span>
    </>
  )

  const hint = picked ? 'Save your reason above first' : g === 'fix' ? 'Pick a fix above first' : 'Pick an option above first'
  const bar =
    t.status !== 'open' ? undefined : open.length ? (
      <>
        <span className="text-[14px] leading-5 text-ink-2">
          <span className={g === 'fix' ? 'text-stop' : ''}>{g === 'fix' ? 'Must be fixed before you can approve' : picked ? '1 thing left: save your reason' : `${open.length} thing${open.length === 1 ? '' : 's'} left to decide`}</span>
          <span className="block text-[13px] sm:hidden">{hint}</span>
        </span>
        <span className="flex items-center gap-4">
          <span className="hidden text-[14px] text-ink-2 sm:inline">{hint}</span>
          <Primary disabled>Approve</Primary>
        </span>
      </>
    ) : (
      <>
        <button type="button" onClick={() => setSending(true)} className="text-[14px] leading-5 font-medium text-ink-2 hover:underline">
          Send it back instead
        </button>
        <Primary onClick={() => s.approve(t)}>Approve</Primary>
      </>
    )

  return (
    <Shell narrow bar={bar}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => go('todo')} className="flex items-center gap-1.5 text-[14px] leading-5 font-medium text-ink-2 hover:text-ink">
          <ArrowLeft size={17} /> To do
        </button>
        <div className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
          {pos + 1} of {order.length}
          <Round label="Previous pay change" off={pos === 0} onClick={() => openTicket(order[pos - 1].id)}><ChevronLeft size={17} /></Round>
          <Round label="Next pay change" off={pos === order.length - 1} onClick={() => openTicket(order[pos + 1].id)}><ChevronRight size={17} /></Round>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <h1 className="display text-[32px] leading-[38px]">{title}</h1>
        <p className="text-ink-2">
          {e.role}, {e.level === 'L1' ? `${countryName(e.country)}. ${e.weeklyHours} hours a week` : e.city}. Entered by {mine ? 'you' : ownerName(change.enteredBy)}.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <ChangeCard key={`${change.newAnnualPay}-${change.effectiveDate}-${t.status}`} t={t} />
        {t.status === 'open' && edits && (
          <p className="px-1 text-[13px] leading-[18px] font-medium text-ink-2">
            You changed {edits}. <button type="button" onClick={() => { setPicked(null); s.editChange(t.id, original, 'put back the numbers as entered') }} className="ml-1 font-medium text-brand hover:underline">Put back</button>
          </p>
        )}
      </div>

      {t.status === 'approved' && (
        <Banner g="done" title={`Approved. ${hasGap ? `The ${levelName(e.level)} pay gap ${inCountry(e.country)} ${gapNow(t, employees)}.` : 'It can go to payroll.'}`} small />
      )}
      {t.status === 'sent_back' && (
        <section className="rounded-xl border border-line bg-chip p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <TONE.waiting.Icon size={20} className="shrink-0 text-ink-2" />
            <h2 className="display flex-1 text-[24px] leading-[30px]">{mine ? 'Waiting for a change' : `Waiting for ${owner}`}</h2>
            <TextLink onClick={() => s.reopen(t)}>Reopen</TextLink>
          </div>
          <p className="mt-4 rounded-lg border border-line bg-white p-4 text-[14px] leading-5 whitespace-pre-wrap text-ink-2">{t.sentBackMessage}</p>
        </section>
      )}
      {t.status === 'open' && !open.length && (
        <Banner g="ready" title={`Good to go. Nothing is stopping this ${raise ? 'pay change' : 'offer'}.`} small>
          {t.justification && (
            <p className="mt-2">
              <b className="font-semibold">Reason saved:</b> {t.justification.note}{' '}
              <button type="button" className="font-medium text-brand hover:underline" onClick={() => s.updateTicket(t.id, { justification: null })}>Change</button>
            </p>
          )}
          {t.accepted.length > 0 && (
            <p className="mt-2">
              You chose to go ahead. This is written in the history.{' '}
              <button type="button" className="font-medium text-brand hover:underline" onClick={() => s.updateTicket(t.id, { accepted: [] })}>Change</button>
            </p>
          )}
        </Banner>
      )}

      {t.status === 'open' &&
        open.map((f, i) => (
          <Problem
            key={f.ruleId}
            f={f}
            t={t}
            compact={picked === f.ruleId}
            onPick={(v) => setPicked(v ? f.ruleId : null)}
            last={i === open.length - 1}
            onSend={() => setSending(true)}
            onAccept={(title) => {
              s.updateTicket(t.id, { accepted: [...t.accepted, f.ruleId], activity: [...t.activity, { who: 'You', text: `chose "${title}"`, at: nowLabel() }] })
            }}
          />
        ))}

      <div data-tour="details">
      <MoreGroup>
        {(t.status !== 'approved' || detailed) && <More title={passed === findings.length ? `All ${findings.length} checks passed` : `All ${findings.length} checks (${passed} passed)`}>
          <ul className="flex flex-col gap-3">
            {findings.map((f, i) => {
              const n = narrator.explain(f)
              const tone = TONE[f.severity === 'block' ? 'fix' : isError(f) ? 'decide' : 'ready']
              return (
                <li key={i} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                  <span className="flex min-w-0 flex-1 basis-[320px] items-start gap-2.5">
                    <tone.Icon size={17} className={cn('mt-0.5 shrink-0', tone.text)} />
                    <span>{isError(f) && !detailed ? n.title : `${n.title}: ${n.explanation}`}</span>
                  </span>
                  <span className="flex items-center gap-3 pl-7 text-[13px] sm:pl-0">
                    {!f.ruleId.startsWith('INT_') ? (
                      <>
                        <MonoChip>{n.citation.replace(' · ', ', ')}</MonoChip>
                        {n.sourceUrl && <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">Source</a>}
                      </>
                    ) : (
                      <span className="font-medium text-ink-2">Company policy, not a law</span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </More>}
        {hasGap && (detailed || (t.status === 'open' && open.some((f) => f.needsJustification))) && (
          <More title="How the gap is worked out">
            <GapMaths t={t} />
          </More>
        )}
        {(t.status !== 'open' || open.length > 0 || detailed) && <More title="History" open={t.status === 'approved'}>
          <ol className="flex flex-col gap-3">
            {[t.activity[0], { who: 'Upstream', text: `ran ${findings.length} checks`, at: '' }, ...t.activity.slice(1)].map((a, i, all) => {
              const last = t.status === 'approved' && i === all.length - 1
              return (
                <li key={i} className={cn('flex items-center gap-3', a.who !== 'You' && 'text-ink-2', last && 'font-semibold')}>
                  {last ? <TONE.ready.Icon size={16} className="-ml-1 shrink-0 text-brand" /> : <span className={cn('size-2 shrink-0 rounded-full', a.who === 'You' ? 'bg-brand' : 'bg-[#bec9c6]')} />}
                  <span>
                    {a.who} {a.text}
                    {a.at && <span className="font-normal text-ink-2">, {a.at.replace('Today, ', '')}</span>}
                  </span>
                </li>
              )
            })}
          </ol>
          {detailed && <p className="mt-3 text-[13px] text-ink-2">Reference {t.id}</p>}
        </More>}
      </MoreGroup>
      </div>

      {t.status === 'open' && open.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-ink-2">Ask a question</span>
            {[...(hasGap ? ['What is the most I can pay?'] : []), hasGap ? 'What happens if we do nothing?' : 'Why is this a problem?'].map((x) => (
              <button key={x} type="button" onClick={() => ask(x)} className="rounded-full border border-line bg-white px-[15px] py-[7px] text-[13px] leading-[18px] font-medium hover:border-brand">{x}</button>
            ))}
          </div>
          {q && (
            <p aria-live="polite" className="rounded-xl border border-line bg-white p-4 text-[14px] leading-5">
              <b className="font-semibold">{q.ask}</b>
              <br />
              {q.answer}
            </p>
          )}
        </div>
      )}

      {t.status === 'approved' && (
        <div className="flex flex-wrap items-center gap-6">
          {next && <Primary onClick={() => openTicket(next.id)}>Next: {next.change.employee.name} <ArrowRight size={16} /></Primary>}
          <TextLink className="text-ink-2" onClick={() => go('todo')}>Back to To do</TextLink>
        </div>
      )}
      {sending && <SendBack t={t} findings={findings.filter((f) => open.includes(f))} onClose={() => setSending(false)} />}
    </Shell>
  )
}

const Round = ({ label, off, onClick, children }: { label: string; off: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-label={label} disabled={off} onClick={onClick} className="grid size-8 place-items-center rounded-full border border-line bg-white text-ink hover:border-brand disabled:cursor-default disabled:opacity-40">
    {children}
  </button>
)

const gapNow = (t: Ticket, employees: Parameters<typeof payGap>[0]) => {
  const g = payGap(employees.filter((x) => categoryKey(x) === categoryKey(t.change.employee))).gapPct
  return g === null ? 'cannot be worked out' : `is now ${Math.abs(g).toFixed(1)}%`
}

function describeEdits(t: Ticket): string {
  const { change: c, original: o } = t
  const out: string[] = []
  if (c.newAnnualPay !== o.newAnnualPay) out.push(`pay from ${money(o.newAnnualPay, c.employee.currency)} to ${money(c.newAnnualPay, c.employee.currency)}`)
  if (c.effectiveDate !== o.effectiveDate) out.push(`the start from ${fmtDate(o.effectiveDate)} to ${fmtDate(c.effectiveDate)}`)
  if (c.employee.contract !== o.employee.contract) out.push('the contract to a regular one')
  if (c.employee.in?.basic !== o.employee.in?.basic) out.push(`basic pay from ${money(o.employee.in!.basic, 'INR')} to ${money(c.employee.in!.basic, 'INR')}`)
  return out.join(', and ')
}

function ChangeCard({ t }: { t: Ticket }) {
  const { editChange } = useStore()
  const { change } = t
  const e = change.employee
  const fmt = money(change.newAnnualPay, e.currency)
  const [v, setV] = useState(fmt)
  const [date, setDate] = useState(change.effectiveDate)
  const raise = change.kind === 'raise'
  const live = t.status === 'open'
  const delta = raise && e.annualPay ? (change.newAnnualPay / e.annualPay - 1) * 100 : 0
  const commit = () => {
    const n = Math.round(Number(v.replace(/[^\d.]/g, '')))
    if (n > 0 && n !== change.newAnnualPay) editChange(t.id, { ...change, newAnnualPay: n }, `changed pay to ${money(n, e.currency)} a year`)
    else setV(fmt)
  }
  const pctTag = raise && <span className="text-[13px] font-medium text-brand">{delta >= 0 ? '+' : ''}{delta.toFixed(1)}%</span>
  return (
    <Card tour="change" className="p-4 sm:p-6">
      <h2 className="mb-4 font-semibold">The change</h2>
      <div className={cn('grid gap-4', live ? 'items-end' : 'items-center', raise ? 'grid-cols-[auto_18px_1fr] sm:grid-cols-[auto_18px_1fr_18px_1fr]' : 'grid-cols-1 sm:grid-cols-[1fr_18px_1fr]')}>
        {raise && (
          <>
            <div>
              <p className="text-[13px] leading-[18px] font-medium text-ink-2">Now</p>
              <p className={cn('mt-1', live && 'py-2')}>{money(e.annualPay, e.currency)}</p>
            </div>
            <ArrowRight size={17} className={cn('text-ink-2', live && 'mb-3')} />
          </>
        )}
        <label className="block">
          <span className={cn("mb-1 flex text-[13px] leading-[18px] font-medium text-ink-2", live ? "justify-between" : "gap-2")}>New {pctTag}</span>
          {live ? (
            <input
              value={v}
              inputMode="numeric"
              aria-label="New yearly pay"
              onChange={(ev) => setV(ev.target.value)}
              onBlur={commit}
              onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
              className={inputCls}
            />
          ) : (
            <b className="block font-semibold">{fmt}</b>
          )}
        </label>
        <ArrowRight size={17} className={cn('hidden text-ink-2 sm:block', live && 'mb-3')} />
        <label className={cn('col-span-full grid grid-cols-[1fr_1.4fr] items-center sm:col-span-1 sm:block')}>
          <span className="block sm:mb-1 text-[13px] leading-[18px] font-medium text-ink-2">Starts</span>
          {live ? (
            <DateField
              value={date}
              min="2026-06-07"
              label="Start date"
              onChange={setDate}
              onBlur={() => {
                if (date && date >= '2026-06-07' && date !== change.effectiveDate) editChange(t.id, { ...change, effectiveDate: date }, `moved the start to ${fmtDate(date)}`)
                else setDate(change.effectiveDate)
              }}
            />
          ) : (
            <span className="block">{fmtDate(change.effectiveDate)}</span>
          )}
        </label>
      </div>
      {live && !describeEdits(t) && <p className="mt-4 text-[13px] leading-[18px] font-medium text-ink-2">Change a number and the checks run again.</p>}
    </Card>
  )
}

const BANNER: Record<Group, string> = {
  fix: 'bg-stop-bg border-stop/20',
  decide: 'bg-amber-bg border-amber/25',
  ready: 'bg-brand-soft border-brand/20',
  waiting: 'bg-chip border-line',
  done: 'bg-brand-soft border-brand/20',
}
function Banner({ g, title, children, small }: { g: Group; title: string; children?: ReactNode; small?: boolean }) {
  const { Icon, label, text } = TONE[g]
  return (
    <section data-tour="problem" className={cn('flex gap-4 rounded-xl border p-4 sm:p-6', small && 'items-start sm:items-center', BANNER[g])}>
      <Icon size={22} className={cn('mt-0.5 hidden shrink-0 sm:block', text)} />
      <div className="min-w-0 flex-1">
        <p className={cn('flex items-center gap-1.5 text-[13px] leading-[18px] font-medium tracking-[0.3px] uppercase', text)}><Icon size={16} className="sm:hidden" /> {g === 'done' ? 'Approved' : label}</p>
        <h2 className={cn('display mt-1', small ? 'text-[24px] leading-[30px]' : 'text-[26px] leading-[30px] sm:text-[32px] sm:leading-[38px]')}>{title}</h2>
        {children}
      </div>
    </section>
  )
}

function Problem({ f, t, compact, onPick, last, onSend, onAccept }: { f: Finding; t: Ticket; compact: boolean; onPick: (on: boolean) => void; last: boolean; onSend: () => void; onAccept: (title: string) => void }) {
  const { employees, editChange, updateTicket } = useStore()
  const { change } = t
  const e = change.employee
  const n = narrator.explain(f)
  const fixes = useMemo(() => fixesFor(f, change, populationBefore(change, employees)), [f.ruleId, change, employees]) // eslint-disable-line react-hooks/exhaustive-deps
  const block = f.severity === 'block'
  const remedy = f.needsJustification ? remedyFor(change, populationBefore(change, employees)) : null
  const accept = !block && !f.needsJustification ? narrator.acceptOption(f.ruleId) : null
  const owner = firstName(change.enteredBy)
  const pay = money(change.newAnnualPay, e.currency)
  const g: Group = block ? 'fix' : 'decide'
  const law = lawFor(e.country)
  const fineToday = f.ruleId === 'MIN_WAGE' && f.facts.fineToday === true && !!law
  const fixOption = (fix: (typeof fixes)[number]) => {
    const o = narrator.option(fix)
    return <Option key={fix.id} title={o.title} detail={compact && o.short ? o.short : o.detail} tag={block ? 'Quickest fix' : undefined} small={compact} onClick={() => { onPick(false); editChange(t.id, fix.change, o.log) }} />
  }
  return (
    <>
      {compact ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber/25 bg-amber-bg px-4 py-3 sm:px-6">
          <TONE.decide.Icon size={19} className="text-amber" /> <span className="text-[13px] font-medium text-amber">Decide</span> <b className="font-semibold">{n.title}</b>
        </div>
      ) : (
        <Banner g={g} title={n.title}>
          <p className="mt-2">{n.explanation}</p>
          {f.ruleId === 'EU_PTD_ART10' && <GapBar f={f} />}
          {f.ruleId === 'MIN_WAGE' && typeof f.facts.actual === 'number' && <TwoBars a={f.facts.actual} b={Number(f.facts.min)} cur={e.currency} />}
          {fineToday && (
            <p className="mt-3 flex items-start gap-2 text-[14px] leading-5">
              <Info size={16} className="mt-0.5 shrink-0" /> It would be fine today ({exact(rateAt(law, AS_OF)!.rate, e.currency)}). The rule changes before this raise starts.
            </p>
          )}
        </Banner>
      )}
      <section data-tour="options" className="flex flex-col gap-4">
        <h2 className="text-[18px] leading-6 font-semibold">{block ? 'How do you want to fix it?' : 'What do you want to do?'}</h2>
        <div className="flex flex-col gap-2">
          {!f.needsJustification && fixes.map(fixOption)}
          {f.needsJustification &&
            (compact ? (
              <div className="rounded-xl border-2 border-brand bg-white p-4 sm:p-6">
                <button type="button" onClick={() => onPick(false)} className="flex w-full items-center gap-4 text-left">
                  <Radio on />
                  <span>
                    <b className="block font-semibold">Keep {pay} and write a reason</b>
                    <span className="block text-[14px] leading-5 text-ink-2">We save it as evidence. Takes about a minute.</span>
                  </span>
                </button>
                <div className="mt-6 border-t border-line pt-6 sm:pl-7">
                  <ReasonForm
                    who={e.name}
                    question={`Why is this ${change.kind === 'raise' ? 'raise' : 'offer'} fair?`}
                    note={`Only write what you can prove. ${e.name.split(' ')[0]} may ask to see how pay is decided.`}
                    onSave={(reason, note) => {
                      onPick(false)
                      updateTicket(t.id, {
                        justification: { categoryKey: categoryKey(e), reason, note, date: AS_OF, by: 'You' },
                        activity: [...t.activity, { who: 'You', text: 'wrote a reason', at: nowLabel() }],
                      })
                    }}
                  />
                </div>
              </div>
            ) : (
              <Option title={`Keep ${pay} and write a reason`} detail="We save it as evidence. Takes about a minute." onClick={() => onPick(true)} />
            ))}
          {remedy && !compact && (
            <Option
              title={`Keep ${pay} and raise the lower-paid group`}
              detail={`About ${money(Math.ceil(remedy.cost / 100) * 100, e.currency)} a year across ${remedy.people} ${remedy.group === 'F' ? 'women' : 'men'} brings the gap to 4.9%. EU law gives 6 months. Those raises need their own approval.`}
              onClick={() => updateTicket(t.id, { accepted: [...t.accepted, REMEDY], activity: [...t.activity, { who: 'You', text: 'chose to keep the raise and plan raises for the lower-paid group', at: nowLabel() }] })}
            />
          )}
          {f.needsJustification && fixes.map(fixOption)}
          {accept && <Option title={accept.title} detail={accept.detail} onClick={() => onAccept(accept.title)} />}
          {last && <Option title={owner === 'You' ? 'Set it aside for now' : `Send it back to ${owner}`} detail={owner === 'You' ? 'Keep a note of what needs to change.' : compact ? 'We write the message' : 'We write the message. You can edit it.'} small={compact} onClick={onSend} />}
        </div>
      </section>
    </>
  )
}

const Radio = ({ on }: { on?: boolean }) => <span className={cn('size-[18px] shrink-0 rounded-full border bg-white', on ? 'border-[6px] border-brand' : 'border-[#bec9c6]')} />
const Option = ({ title, detail, tag, small, onClick }: { title: string; detail: string; tag?: string; small?: boolean; onClick: () => void }) => (
  <button type="button" onClick={onClick} className={cn('flex w-full items-center gap-4 rounded-xl border border-line bg-white px-4 text-left hover:border-brand sm:px-6', small ? 'py-[14px]' : 'py-5 sm:py-6')}>
    <Radio />
    <span className={cn('min-w-0 flex-1', small && 'flex flex-wrap items-baseline justify-between gap-x-4')}>
      <span className="flex flex-wrap items-center gap-2.5 font-semibold">
        {title}
        {tag && <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[13px] leading-[18px] font-medium text-brand">{tag}</span>}
      </span>
      <span className="block text-[14px] leading-5 text-ink-2">{detail}</span>
    </span>
  </button>
)

function GapBar({ f }: { f: Finding }) {
  const before = f.facts.before === null ? null : Math.abs(Number(f.facts.before))
  const after = Math.abs(Number(f.facts.after))
  const limit = Number(f.facts.threshold)
  const max = Math.max(10, Math.ceil(after + 2))
  const x = (n: number) => `${(n / max) * 100}%`
  return (
    <div className="mt-4 rounded-lg border border-amber/20 bg-white px-4 pt-9 pb-4" role="img" aria-label={`Gap now ${before?.toFixed(1) ?? 'unknown'} percent, after ${after.toFixed(1)} percent, limit ${limit} percent`}>
      <div className="relative h-2 rounded-full bg-track">
        <div className="absolute inset-y-0 left-0 rounded-full bg-amber/30" style={{ width: x(after) }} />
        <div className="absolute -top-2 h-6 border-l-2 border-dashed border-ink-2" style={{ left: x(limit) }} />
        {before !== null && <div className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-2 bg-white" style={{ left: x(before) }} />}
        <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber" style={{ left: x(after) }} />
        {before !== null && <span className="absolute -top-7 pr-2 text-[13px] leading-[18px] font-medium whitespace-nowrap text-ink-2" style={{ right: `calc(100% - ${x(before)})` }}>Now {before.toFixed(1)}%</span>}
        <span className="absolute -top-7 pl-1 text-[13px] leading-[18px] font-semibold whitespace-nowrap text-amber" style={{ left: x(after) }}>After {after.toFixed(1)}%</span>
      </div>
      <div className="relative mt-3 flex justify-between text-[13px] leading-[18px] text-ink-2">
        <span>0%</span>
        <span className="absolute -translate-x-1/2 font-medium" style={{ left: x(limit) }}>{limit}% limit</span>
        <span>{max}%</span>
      </div>
    </div>
  )
}

function GapMaths({ t }: { t: Ticket }) {
  const { employees } = useStore()
  const { change } = t
  const key = categoryKey(change.employee)
  const pop = populationBefore(change, employees).filter((x) => categoryKey(x) === key)
  const b = payGap(pop)
  const a = payGap(withChange(pop, change.employee, change.newAnnualPay))
  const hidden = Math.min(b.nM, b.nF, a.nM, a.nF) < 3
  return (
    <div className="flex flex-col gap-3">
      <p>We compare average hourly pay for men and women in {groupName(key)}. Gap = (men's average − women's average) ÷ men's average.</p>
      {hidden ? (
        <p className="text-ink-2">The averages are hidden, because one of the groups has fewer than 3 people.</p>
      ) : (
        <table className="w-full text-left">
          <thead className="text-[13px] text-ink-2"><tr><th className="py-1 font-medium" /><th className="font-medium">Before</th><th className="font-medium">After</th></tr></thead>
          <tbody>
            <tr><td className="py-1">Men ({a.nM})</td><td>{money(b.meanM, 'EUR', 2)}</td><td>{money(a.meanM, 'EUR', 2)}</td></tr>
            <tr><td className="py-1">Women ({a.nF})</td><td>{money(b.meanF, 'EUR', 2)}</td><td>{money(a.meanF, 'EUR', 2)}</td></tr>
            <tr className="font-semibold"><td className="py-1">Gap</td><td>{Math.abs(b.gapPct ?? 0).toFixed(1)}%</td><td>{Math.abs(a.gapPct ?? 0).toFixed(1)}%</td></tr>
          </tbody>
        </table>
      )}
      <p className="text-ink-2">Hourly pay is yearly pay divided by hours, so part-time work does not count as a gap. A gap counts whichever side is paid more.</p>
    </div>
  )
}

function SendBack({ t, findings, onClose }: { t: Ticket; findings: Finding[]; onClose: () => void }) {
  const { sendBack } = useStore()
  const name = ownerName(t.change.enteredBy)
  const [msg, setMsg] = useState(() => narrator.sendBackMessage(findings, t.change.employee, name))
  return (
    <Modal title={name === 'You' ? 'Set it aside' : `Send back to ${name}`} onClose={onClose}>
      <textarea value={msg} onChange={(ev) => setMsg(ev.target.value)} rows={11} aria-label="Message" className={inputCls} />
      <p className="mt-2 text-[13px] leading-[18px] font-medium text-ink-2">It never shows what a colleague earns. Demo: no email is sent.</p>
      <div className="mt-5 flex justify-end gap-4">
        <Outline onClick={onClose}>Cancel</Outline>
        <Primary disabled={!msg.trim()} onClick={() => { sendBack(t, msg.trim()); onClose() }}>{name === 'You' ? 'Set aside' : 'Send back'}</Primary>
      </div>
    </Modal>
  )
}
