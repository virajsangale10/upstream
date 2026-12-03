// To do (home). Figma: 13:4, phone 13:2245.
import { useMemo, useState } from 'react'
import { ArrowRight, ChevronRight, Plus, Search } from 'lucide-react'
import { allReadiness, deMinWageImpact } from '../engine/readiness'
import { openProblems } from '../engine/resolve'
import { narrator } from '../narrator/narrator'
import { AS_OF } from '../rules/packs'
import { COUNTRY_NAME, fmtDate, money } from '../lib'
import { firstName, GROUP_ORDER, groupOf, ticketFindings, useStore, type Group, type Ticket } from '../state/store'
import { Card, PageHeader, Pill, Primary, Shell, Status, TextLink, TONE } from '../components/ui'

export default function Todo() {
  const { tickets, employees, justifications, companyName, go, open, setTour } = useStore()
  const [filter, setFilter] = useState<Group | 'all'>('all')
  const [q, setQ] = useState('')

  const rows = useMemo(
    () =>
      tickets
        .map((t) => ({ t, g: groupOf(t, employees), why: reason(t) }))
        .sort((a, b) => GROUP_ORDER.indexOf(a.g) - GROUP_ORDER.indexOf(b.g)),
    [tickets, employees], // eslint-disable-line react-hooks/exhaustive-deps
  )
  function reason(t: Ticket): string {
    if (t.status === 'approved') return 'Approved'
    if (t.status === 'sent_back') return `Waiting for ${firstName(t.change.enteredBy)}`
    const p = openProblems(ticketFindings(t, employees), { justified: !!t.justification, accepted: t.accepted })
    if (!p.length) return t.justification ? 'Reason saved' : t.accepted.length ? 'Risk noted' : 'All checks passed'
    const s = narrator.explain(p[0]).title.replace(/^This (is )?/, '')
    return s[0].toUpperCase() + s.slice(1) + (p.length > 1 ? `, and ${p.length - 1} more` : '')
  }

  const count = (g: Group) => rows.filter((r) => r.g === g).length
  const need = count('fix') + count('decide')
  const ready = count('ready')
  const shown = rows.filter((r) => (filter === 'all' || r.g === filter) && `${r.t.change.employee.name} ${r.t.change.employee.role}`.toLowerCase().includes(q.trim().toLowerCase()))

  const de = useMemo(() => deMinWageImpact(employees, AS_OF), [employees])
  const noReason = useMemo(() => allReadiness(employees, justifications, AS_OF).reduce((s, e) => s + e.over - e.justified, 0), [employees, justifications])

  return (
    <Shell>
      <PageHeader
        title={need ? `${need} pay change${need === 1 ? '' : 's'} need${need === 1 ? 's' : ''} you` : ready ? `${ready} ready to approve` : 'All done'}
        sub={`${companyName}. ${need && ready ? `${ready} more ${ready === 1 ? 'is' : 'are'} ready to approve.` : need ? '' : ready ? 'Nothing else needs you.' : 'Nothing needs you right now.'}`}
      >
        <div className="flex w-full flex-col-reverse items-center gap-x-6 gap-y-3 sm:w-auto sm:flex-row">
          <TextLink onClick={() => setTour(0)}>Show me around</TextLink>
          <div data-tour="new" className="w-full sm:w-auto">
            <Primary onClick={() => go('new')} className="w-full sm:w-auto">
              <Plus size={18} /> Check a pay change
            </Primary>
          </div>
        </div>
      </PageHeader>

      <section aria-label="Pay changes" className="flex flex-col gap-4 sm:mt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Pill on={filter === 'all'} onClick={() => setFilter('all')}>
              All <span className="text-[13px]">{rows.length}</span>
            </Pill>
            {GROUP_ORDER.map((g) => (
              <span key={g} className={(g === 'waiting' || g === 'done') && !count(g) ? 'hidden sm:block' : ''}><Pill on={filter === g} onClick={() => setFilter(g)}>
                {TONE[g].label} <span className="text-[13px]">{count(g)}</span>
              </Pill></span>
            ))}
          </div>
          <label className="relative w-full sm:w-56">
            <Search size={17} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" placeholder="Search people" className="h-[36px] w-full rounded-xl border border-line bg-white pr-3 pl-9 text-[14px] placeholder:text-ink-2" />
          </label>
        </div>

        <ul data-tour="list" className="flex flex-col gap-2">
          {shown.map(({ t, g, why }) => {
            const e = t.change.employee
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => open(t.id)}
                  className="grid w-full grid-cols-[1fr_20px] items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-white px-4 py-4 text-left hover:border-brand sm:px-6 md:grid-cols-[116px_minmax(0,1.3fr)_minmax(0,1.15fr)_minmax(0,1.4fr)_20px]"
                >
                  <span>
                    <Status g={g} />
                  </span>
                  <ChevronRight size={18} className="text-ink-2 md:hidden" />
                  <span className="col-span-2 md:col-span-1">
                    <span className="block font-semibold">{e.name}</span>
                    <span className="block text-[14px] leading-5 text-ink-2">
                      {e.role}, {COUNTRY_NAME[e.country]}
                    </span>
                  </span>
                  <span className="col-span-2 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line pt-2 md:col-span-1 md:block md:border-0 md:pt-0">
                    <span className="block whitespace-nowrap">
                      {t.change.kind === 'raise' ? `${money(e.annualPay, e.currency)} → ` : 'Offer '}
                      {money(t.change.newAnnualPay, e.currency)}
                    </span>
                    <span className="block text-[13px] leading-[18px] font-medium text-ink-2">Starts {fmtDate(t.change.effectiveDate)}</span>
                  </span>
                  <span className="col-span-2 text-[14px] leading-5 md:col-span-1">{why}</span>
                  <ChevronRight size={18} className="hidden text-ink-2 md:block" />
                </button>
              </li>
            )
          })}
          {!shown.length && <li className="rounded-xl border border-line bg-white px-6 py-8 text-center text-ink-2">{q ? `No one called "${q}" here.` : 'Nothing here.'}</li>}
        </ul>
      </section>

      <section className="flex flex-col gap-4 sm:mt-2">
        <h2 className="text-[18px] leading-6 font-semibold">Coming up</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="flex flex-col items-start justify-between gap-4 p-6">
            <p>
              {de && de.rows.length ? `German minimum wage goes up on ${fmtDate(de.effectiveFrom)}. ${de.rows.length} ${de.rows.length === 1 ? 'person needs' : 'people need'} a look.` : 'Everyone in Germany is already above the next minimum wage.'}
            </p>
            <TextLink onClick={() => go('radar')}>
              See who <ArrowRight size={15} />
            </TextLink>
          </Card>
          <Card className="flex flex-col items-start justify-between gap-4 p-6">
            <p>{noReason ? `${noReason} job group${noReason === 1 ? ' has' : 's have'} a pay gap with no written reason.` : 'Every pay gap of 5% or more has a written reason.'}</p>
            <TextLink onClick={() => go('readiness')}>
              {noReason ? 'Add reasons' : 'See pay gaps'} <ArrowRight size={15} />
            </TextLink>
          </Card>
        </div>
      </section>
    </Shell>
  )
}
