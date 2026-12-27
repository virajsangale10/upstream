// Law changes. Figma: 13:1248.
import { useMemo, useState, type ReactNode } from 'react'
import { ArrowRight, CircleCheck, Clock } from 'lucide-react'
import type { PayChange } from '../domain/types'
import { allReadiness, deMinWageImpact, inWagesImpact, type WageImpact } from '../engine/readiness'
import { narrator, perUnit } from '../narrator/narrator'
import { LAWS, lawFor, nextRate, rateAt } from '../rules/laws'
import { AS_OF, ruleById } from '../rules/packs'
import { cn, countryName, exact, fmtDate, money } from '../lib'
import { useStore } from '../state/store'
import { Card, PageHeader, Primary, Shell, Status, TextLink } from '../components/ui'

export default function RuleRadar() {
  const { employees, justifications, tickets, newTicket, bulkTickets, open, go, detailed } = useStore()
  const [card, setCard] = useState<'de' | 'in' | null>('de')
  const [miniOnly, setMiniOnly] = useState(false)
  const [all, setAll] = useState(false)
  const de = useMemo(() => deMinWageImpact(employees, AS_OF), [employees])
  const eu = useMemo(() => allReadiness(employees, justifications, AS_OF), [employees, justifications])
  const ind = useMemo(() => inWagesImpact(employees, AS_OF), [employees])

  const ticketFor = (id: string) => tickets.find((t) => t.change.employee.id === id && t.status !== 'approved')
  const toChange = (r: WageImpact): PayChange => ({ kind: 'raise', employee: r.employee, newAnnualPay: r.requiredAnnualPay, // Anyone already below today's minimum can't wait for the new rate.
    effectiveDate: r.hourly < de!.from ? '2026-12-01' : de!.effectiveFrom, enteredBy: 'You' })
  const rows = de?.rows ?? []
  const raises = rows.filter((r) => !r.exceedsMinijob && !ticketFor(r.employee.id))
  const minis = rows.filter((r) => r.exceedsMinijob)
  const list = miniOnly ? minis : rows
  // First three, plus the first person who is already on the list.
  const listed = list.slice(3).find((r) => ticketFor(r.employee.id)) ?? list[3]
  const shown = all || detailed || miniOnly ? list : [...list.slice(0, 3), ...(listed ? [listed] : [])]

  const euFirst = ruleById('EU_PTD_ART9_150').versions[0].effectiveFrom
  const inScope = eu.filter((x) => x.band.firstReport === euFirst)
  const noReason = eu.reduce((s, x) => s + x.over - x.justified, 0)

  return (
    <Shell>
      <PageHeader title="What's changing, and who it affects" sub="What it means for our 330 people, then every other country we cover." />

      <Change
        tour="law"
        date={de ? fmtDate(de.effectiveFrom) : ''}
        title="German minimum wage goes up"
        tag="Confirmed"
        open={card === 'de'}
        onToggle={() => setCard(card === 'de' ? null : 'de')}
        summary={`${rows.length} people are below it.`}
        link="See who"
      >
        {de && (
          <>
            <p className="display text-[32px] leading-[38px]">
              {money(de.from, 'EUR', 2)} → {money(de.to, 'EUR', 2)} an hour
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[`${rows.length} people are below it`, `+${money(de.totalCost)} a year`, minis.length ? `${minis.length} of them have minijobs` : `Minijobs stay under the new ${money(de.limit)} limit`].map((x) => (
                <p key={x} className="rounded-lg border border-line bg-canvas px-4 py-3 text-[14px] leading-5 font-medium">
                  {x}
                </p>
              ))}
            </div>
            {raises.length > 0 ? (
              <div>
                <Primary onClick={() => bulkTickets(raises.map(toChange), 'You')}>
                  Create {raises.length} raise{raises.length === 1 ? '' : 's'}
                </Primary>
              </div>
            ) : (
              <p className="text-ink-2">No raises left to create. The rest are on your list or have minijobs.</p>
            )}
            {rows.some((r) => r.hourly < de.from) && <p className="text-[14px] leading-5 text-stop">{rows.filter((r) => r.hourly < de.from).length} are below today's minimum too, so their raise is backdated to 1 Dec 2026.</p>}
            {minis.length > 0 && (
              <p className="text-[14px] leading-5 text-ink-2">
                The other {minis.length} have minijobs. A raise would take them over the {money(de.limit)} monthly limit, so decide each one.{' '}
                <TextLink onClick={() => setMiniOnly(!miniOnly)}>{miniOnly ? `Show everyone (${rows.length})` : `Decide ${minis.length} minijobs`}</TextLink>
              </p>
            )}
            <Table head={['Name', 'Now', 'Needs', 'Cost a year', 'Action']}>
              {shown.map((r) => {
                const tk = ticketFor(r.employee.id)
                return (
                  <tr key={r.employee.id} className="border-t border-line">
                    <td className="py-3 pr-3">
                      <span className="flex flex-wrap items-center gap-2 font-semibold">
                        {r.employee.name}
                        {r.hourly < de.from && <Status g="fix" label="Too low today" />}
                        {r.exceedsMinijob && <Status g="decide" label="Minijob" />}
                      </span>
                      {detailed && (
                        <span className="text-[13px] text-ink-2">
                          {r.employee.role}, {r.employee.weeklyHours} hours a week
                        </span>
                      )}
                    </td>
                    <td className="px-3">{money(r.hourly, 'EUR', 2)}</td>
                    <td className="px-3">{money(r.required, 'EUR', 2)}</td>
                    <td className="px-3">{money(r.annualCost)}</td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {tk ? <TextLink className="text-ink-2" onClick={() => open(tk.id)}>Open, already on your list</TextLink> : <TextLink onClick={() => newTicket(toChange(r))}>{r.exceedsMinijob ? 'Decide' : 'Create raise'}</TextLink>}
                    </td>
                  </tr>
                )
              })}
            </Table>
            {!detailed && !miniOnly && list.length > 4 && <TextLink className="sm:-ml-[144px]" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</TextLink>}
            {detailed && <Source law={lawFor('DE')!} text={narrator.radarSummary({ kind: 'de_min_wage', from: de.from, to: de.to, effective: de.effectiveFrom, affected: rows.length, minijobsOver: minis.length, limit: de.limit })} />}
          </>
        )}
      </Change>

      <Change
        date={fmtDate(euFirst)}
        title="First EU pay-gap report is due"
        open={false}
        onToggle={() => go('readiness')}
        link="Go to Pay gaps"
        summary={`${inScope.length} of our ${eu.length} EU offices must report${inScope.length ? `: ${inScope.map((x) => countryName(x.country)).join(', ')}` : ''}. ${noReason ? `${noReason} job group${noReason === 1 ? ' still needs' : 's still need'} a written reason.` : 'Every gap has a written reason.'}`}
      />

      <Change
        date="Since Nov 2025"
        title="India: basic pay counts as at least half of total pay"
        tag="In force"
        open={card === 'in'}
        onToggle={() => setCard(card === 'in' ? null : 'in')}
        link="See who"
        summary={`${ind.length} people affected.`}
      >
        <Table head={['Name', 'Basic pay', 'Counted now', 'Would count', 'Action']}>
          {ind.map(({ employee: e, finding: f }) => {
            const tk = ticketFor(e.id)
            return (
              <tr key={e.id} className="border-t border-line">
                <td className="py-3 pr-3 font-semibold">{e.name}</td>
                <td className="px-3">{Number(f.facts.wagesPct).toFixed(0)}% of total</td>
                <td className="px-3">{money(Number(f.facts.currentBase), 'INR')}</td>
                <td className="px-3">{money(Number(f.facts.statutoryBase), 'INR')}</td>
                <td className="py-3 pl-3 text-right whitespace-nowrap">
                  {tk ? (
                    <TextLink className="text-ink-2" onClick={() => open(tk.id)}>Open, already on your list</TextLink>
                  ) : (
                    <TextLink onClick={() => newTicket({ kind: 'raise', employee: e, newAnnualPay: e.annualPay, effectiveDate: '2026-12-01', enteredBy: 'You' })}>Review pay</TextLink>
                  )}
                </td>
              </tr>
            )
          })}
        </Table>
        {detailed && <Source law={ruleById('IN_WAGES_50')} text={narrator.radarSummary({ kind: 'in_codes', affected: ind.length, total: employees.filter((e) => e.country === 'IN').length })} />}
      </Change>

      <section className="flex flex-col gap-3 sm:mt-2">
        <h2 className="text-[18px] leading-6 font-semibold">Minimum pay changes in the other countries</h2>
        <Card className="divide-y divide-line">
          {LAWS.flatMap((l) => (l.code === 'DE' ? [] : [{ l, now: rateAt(l, AS_OF), next: nextRate(l, AS_OF) }]))
            .filter((x) => x.now && x.next)
            .sort((a, b) => a.next!.from.localeCompare(b.next!.from) || a.l.country.localeCompare(b.l.country))
            .map(({ l, now, next }) => (
              <div key={l.code} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-[14px] leading-5 sm:grid-cols-[1.2fr_2fr_auto_auto] sm:px-6">
                <b className="font-semibold">{l.country}</b>
                <span className="col-span-2 row-start-2 text-ink-2 sm:col-span-1 sm:row-start-auto">
                  {exact(now!.rate, l.currency)} → <b className="font-semibold text-ink">{perUnit(next!.rate, l.currency, l.per)}</b>
                </span>
                <span className="text-ink-2">{fmtDate(next!.from)}</span>
                <a className="col-start-2 row-start-2 text-right font-medium text-brand hover:underline sm:col-start-auto sm:row-start-auto" href={l.sourceUrl} target="_blank" rel="noreferrer">Source</a>
              </div>
            ))}
        </Card>
      </section>
    </Shell>
  )
}

function Change({ tour, date, title, tag, pending, open, onToggle, summary, link, children }: { tour?: string; date: string; title: string; tag?: string; pending?: boolean; open: boolean; onToggle: () => void; summary: string; link: string; children?: ReactNode }) {
  return (
    <Card tour={tour} className="p-4 sm:p-6">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <span className="w-[120px] shrink-0 rounded-lg border border-line bg-canvas px-2 py-2.5 text-center font-semibold">{date}</span>
        <div className="min-w-0 flex-1 basis-[260px]">
          <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[18px] leading-6 font-semibold">
            <button type="button" aria-expanded={open} onClick={onToggle} className="text-left">
              {title}
            </button>
            {tag && !open && <Tag tag={tag} pending={pending} />}
          </h2>
          {!open && <p className="mt-1 text-[14px] leading-5 text-ink-2">{summary}</p>}
        </div>
        {open ? (
          tag && <Tag tag={tag} pending={pending} />
        ) : (
          <TextLink onClick={onToggle} className="mt-3">
            {link} <ArrowRight size={15} />
          </TextLink>
        )}
      </div>
      {open && children && <div className="mt-3 flex flex-col gap-4 sm:-mt-3 sm:pl-[144px]">{children}</div>}
    </Card>
  )
}

const Tag = ({ tag, pending }: { tag: string; pending?: boolean }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] leading-[18px] font-medium', pending ? 'bg-amber-bg text-amber' : 'bg-brand-soft text-brand')}>
    {pending ? <Clock size={14} /> : <CircleCheck size={14} />} {tag}
  </span>
)

const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="overflow-x-auto border-t border-line pt-3 sm:-ml-[144px]">
    <table className="w-full min-w-[640px] text-[14px] leading-5">
      <thead className="text-left text-[13px] text-ink-2">
        <tr>
          {head.map((h, i) => (
            <th key={i} className={cn('px-3 py-2.5 font-medium', i === 0 && 'pl-0', i === head.length - 1 && 'pr-0 text-right')}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
)

function Source({ law: r, text }: { law: { law: string; sourceUrl: string; sourceName: string }; text: string[] }) {
  return (
    <div className="flex flex-col gap-2 text-[14px] leading-5 text-ink-2">
      {text.map((t) => (
        <p key={t}>{t}</p>
      ))}
      <p>
        <span className="font-mono text-[13px]">{r.law}</span>{' '}
        <a className="ml-2 font-medium text-brand hover:underline" href={r.sourceUrl} target="_blank" rel="noreferrer">
          Source: {r.sourceName}
        </a>
      </p>
    </div>
  )
}
