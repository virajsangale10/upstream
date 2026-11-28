// Rule-Change Radar: matches Figma frame "Rule-Change Radar" (UPSTREAM UI).
import { useMemo, useState, type ReactNode } from 'react'
import { allReadiness, deMinWageImpact, inWagesImpact } from '../engine/readiness'
import { narrator } from '../narrator/narrator'
import { AS_OF, nextVersion, ruleById, versionAt } from '../rules/packs'
import { cn, fmtDate, money } from '../lib'
import { useStore } from '../state/store'
import { Card, DotChip, MonoChip, OutlineButton, PageHeader, TopNav } from '../components/ui'

type Key = 'de' | 'eu' | 'in'

export default function RuleRadar() {
  const { employees, justifications, newTicket, go } = useStore()
  const [sel, setSel] = useState<Key>('de')
  const [showAll, setShowAll] = useState(false)

  const de = useMemo(() => deMinWageImpact(employees, AS_OF)!, [employees])
  const eu = useMemo(() => allReadiness(employees, justifications, AS_OF), [employees, justifications])
  const ind = useMemo(() => inWagesImpact(employees, AS_OF), [employees])
  const euFirst = ruleById('EU_PTD_ART9_150').versions[0].effectiveFrom
  const euInScope = eu.filter((x) => x.band.firstReport === euFirst)
  const overUnjustified = eu.reduce((s, x) => s + x.over - x.justified, 0)
  const inTotal = employees.filter((e) => e.country === 'IN').length

  const markers: { key: Key; date: string; label: string }[] = [
    { key: 'de', date: fmtDate(de.effectiveFrom), label: `${fmtDate(de.effectiveFrom)} · DE minimum wage ${money(de.from, 'EUR', 2)} → ${money(de.to, 'EUR', 2)}/h` },
    { key: 'eu', date: fmtDate(euFirst), label: `${fmtDate(euFirst)} · EU pay-gap reports due (150+ employees)` },
    { key: 'in', date: 'Date pending', label: 'India labour code rules: date pending' },
  ]

  return (
    <div className="min-h-screen bg-canvas">
      <TopNav chip="DE · EU · IN" />
      <main className="mx-auto flex max-w-[1280px] flex-col gap-6 px-6 pt-8 pb-24">
        <PageHeader title="Rule-Change Radar" sub="Upcoming law changes that affect your next payroll runs." />

        {/* Timeline */}
        <Card className="p-[17px]">
          <div className="relative grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="absolute top-[14px] right-6 left-6 hidden h-px bg-line md:block" />
            {markers.map((m) => {
              const on = sel === m.key
              return (
                <button
                  key={m.key}
                  onClick={() => {
                    setSel(m.key)
                    setShowAll(false)
                  }}
                  className={cn('relative flex flex-col items-start gap-2 rounded-xl border p-[13px] text-left', on ? 'border-brand bg-subtle' : 'border-line bg-white hover:bg-subtle')}
                >
                  <span className="flex items-center gap-2">
                    <span className={cn('size-3 rounded-full', on ? 'bg-brand shadow-[0_0_0_4px_#c5e6e1]' : 'bg-ink-3')} />
                    <MonoChip className={on ? 'border border-line bg-white px-[9px] py-[3px] text-ink' : ''}>{m.date}</MonoChip>
                  </span>
                  <span className={cn('text-[13px] leading-[18px]', on ? 'text-ink' : 'text-ink-2')}>{m.label}</span>
                </button>
              )
            })}
          </div>
        </Card>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Main card */}
          <Card className="overflow-hidden lg:col-span-9">
            {sel === 'de' && (
              <Detail
                title={`Germany minimum wage → ${money(de.to, 'EUR', 2)}/h`}
                cite="MiLoG · §1"
                stats={[
                  [String(de.rows.length), 'employees affected'],
                  [`+${money(de.totalCost)}`, 'annual cost'],
                  [String(de.minijobsOver), `minijobs exceed ${money(de.limit)} limit`, true],
                ]}
                head={['Employee', 'Role', 'Contract hours', 'Current hourly rate', 'Required rate', 'Gap', 'Action']}
                right={[2, 3, 4, 5, 6]}
                rows={(showAll ? de.rows : de.rows.slice(0, 8)).map((r) => [
                  <b className="font-semibold text-ink">{r.employee.name}</b>,
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {r.employee.role}
                    {r.hourly < de.from && <MonoChip className="bg-red-50 text-red-800">below {money(de.from, 'EUR', 2)} today</MonoChip>}
                    {r.exceedsMinijob && <MonoChip className="bg-amber-bg text-amber-ink">over {money(de.limit)}/mo</MonoChip>}
                  </span>,
                  `${r.employee.weeklyHours} h/wk`,
                  `${money(r.hourly, 'EUR', 2)}/h`,
                  <span className="text-ink">{money(r.required, 'EUR', 2)}/h</span>,
                  <span className="text-amber-text">-{money(r.required - r.hourly, 'EUR', 2)}/h</span>,
                  <OutlineButton onClick={() => newTicket(r.employee, r.requiredAnnualPay, de.effectiveFrom, 'Created from Rule-Change Radar')}>Create pay change</OutlineButton>,
                ])}
                more={de.rows.length > 8 ? <ShowMore all={showAll} n={de.rows.length} onClick={() => setShowAll(!showAll)} /> : null}
              />
            )}
            {sel === 'eu' && (
              <Detail
                title="EU pay-gap reporting (Art. 9)"
                cite="2023/970 · Art. 9"
                stats={[
                  [`${euInScope.length} of ${eu.length}`, 'EU entities report in 2027'],
                  [fmtDate(euFirst), 'first report due'],
                  [String(overUnjustified), 'gaps ≥ 5% not justified', overUnjustified > 0],
                ]}
                head={['Entity', 'Headcount', 'Reporting band', 'First report', 'Gaps ≥ 5%', 'Justified', 'Action']}
                right={[1, 4, 5, 6]}
                rows={eu.map((x) => [
                  <b className="font-semibold text-ink">Northwind Labs {x.country}</b>,
                  String(x.headcount),
                  x.band.label,
                  x.band.firstReport ? fmtDate(x.band.firstReport) : 'n/a',
                  String(x.over),
                  <span className={x.justified < x.over ? 'text-amber-text' : ''}>
                    {x.justified} of {x.over}
                  </span>,
                  <OutlineButton onClick={() => go('readiness')}>Open readiness</OutlineButton>,
                ])}
              />
            )}
            {sel === 'in' && (
              <Detail
                title="India Code on Wages: 50% wages rule"
                cite="Code on Wages · 2(y)"
                stats={[
                  [String(ind.length), 'employees affected'],
                  [`+${money(ind.reduce((s, x) => s + Number(x.finding.facts.statutoryBase) - Number(x.finding.facts.currentBase), 0), 'INR')}`, 'added statutory wage base / yr'],
                  ['Pending', 'implementing rules', true],
                ]}
                head={['Employee', 'Role', 'Basic + DA', 'Current base', 'Statutory base', 'Gap', 'Action']}
                right={[2, 3, 4, 5, 6]}
                rows={ind.map(({ employee: e, finding: f }) => [
                  <b className="font-semibold text-ink">{e.name}</b>,
                  e.role,
                  `${Number(f.facts.wagesPct).toFixed(1)}% of CTC`,
                  money(Number(f.facts.currentBase), 'INR'),
                  <span className="text-ink">{money(Number(f.facts.statutoryBase), 'INR')}</span>,
                  <span className="text-amber-text">+{money(Number(f.facts.statutoryBase) - Number(f.facts.currentBase), 'INR')}</span>,
                  <OutlineButton onClick={() => newTicket(e, e.annualPay, AS_OF, 'Created from Rule-Change Radar')}>Review structure</OutlineButton>,
                ])}
              />
            )}
          </Card>

          {/* Side panel */}
          <Card className="flex flex-col gap-3 p-5 lg:col-span-3">
            <SidePanel k={sel} de={de} euFirst={euFirst} euInScope={euInScope.length} euTotal={eu.length} overUnjustified={overUnjustified} inAffected={ind.length} inTotal={inTotal} />
          </Card>
        </div>
      </main>
    </div>
  )
}

function SidePanel(p: { k: Key; de: NonNullable<ReturnType<typeof deMinWageImpact>>; euFirst: string; euInScope: number; euTotal: number; overUnjustified: number; inAffected: number; inTotal: number }) {
  const ruleId = p.k === 'de' ? 'DE_MIN_WAGE' : p.k === 'eu' ? 'EU_PTD_ART9_150' : 'IN_WAGES_50'
  const rule = ruleById(ruleId)
  const status = p.k === 'de' ? nextVersion('DE_MIN_WAGE', AS_OF)!.status : versionAt(ruleId, '2099-01-01')!.status
  const paras =
    p.k === 'de'
      ? narrator.radarSummary({ kind: 'de_min_wage', from: p.de.from, to: p.de.to, effective: p.de.effectiveFrom, affected: p.de.rows.length, minijobsOver: p.de.minijobsOver, limit: p.de.limit })
      : p.k === 'eu'
        ? narrator.radarSummary({ kind: 'eu_reports', inScope: p.euInScope, total: p.euTotal, firstReport: p.euFirst, overUnjustified: p.overUnjustified })
        : narrator.radarSummary({ kind: 'in_codes', affected: p.inAffected, total: p.inTotal })
  const chips = p.k === 'de' ? [`Effective ${fmtDate(p.de.effectiveFrom)}`, 'DE · Payroll'] : p.k === 'eu' ? [`First report ${fmtDate(p.euFirst)}`, 'DE · ES · NL'] : ['Notified 21 Nov 2025', 'IN · Payroll']
  return (
    <>
      <div className="flex flex-col items-start gap-2 border-b border-line pb-[13px]">
        <a href={rule.sourceUrl} target="_blank" rel="noreferrer" className="text-[13px] leading-[18px] font-semibold hover:underline">
          Source: {rule.sourceName}
        </a>
        {status === 'in_force' ? <DotChip tone="green">Confirmed</DotChip> : <DotChip tone="amber">Notified · rules pending</DotChip>}
      </div>
      <div className="flex flex-col gap-[11px] text-[13px] leading-[21px] text-ink-2">
        {paras.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </div>
      <div className="flex flex-col items-start gap-2 border-t border-line pt-[13px]">
        {chips.map((c) => (
          <MonoChip key={c}>{c}</MonoChip>
        ))}
      </div>
    </>
  )
}

function Detail({ title, cite, stats, head, right, rows, more }: { title: string; cite: string; stats: [string, string, boolean?][]; head: string[]; right: number[]; rows: ReactNode[][]; more?: ReactNode }) {
  return (
    <>
      <div className="flex flex-col gap-4 border-b border-line px-5 pt-5 pb-[21px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="display text-[28px] leading-[34px]">{title}</h2>
          <MonoChip>{cite}</MonoChip>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map(([v, l, warn]) => (
            <div key={l} className={cn('flex flex-col gap-0.5 rounded-lg px-3.5 py-2.5', warn ? 'bg-amber-bg/45 text-amber-ink' : 'bg-subtle')}>
              <span className="display text-[22px] leading-[28px]">{v}</span>
              <span className={cn('text-[13px] leading-[18px]', !warn && 'text-ink-2')}>{l}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px] leading-[18px]">
          <thead className="border-b border-line bg-subtle">
            <tr>
              {head.map((h, i) => (
                <th key={h} className={cn('px-2 py-2.5 font-medium whitespace-nowrap text-ink-2', i === 0 && 'pl-4', i === head.length - 1 && 'pr-4', right.includes(i) ? 'text-right' : 'text-left')}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className={cn(ri > 0 && 'border-t border-line')}>
                {r.map((c, i) => (
                  <td key={i} className={cn('px-2 py-3 text-ink-2', i !== 1 && 'whitespace-nowrap', i === 0 && 'pl-4', i === r.length - 1 && 'pr-4', right.includes(i) && 'text-right', i === r.length - 1 && '[&>*]:ml-auto')}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more}
    </>
  )
}

const ShowMore = ({ all, n, onClick }: { all: boolean; n: number; onClick: () => void }) => (
  <button onClick={onClick} className="w-full border-t border-line py-2.5 text-[13px] font-medium text-ink-2 hover:bg-subtle hover:text-ink">
    {all ? 'Show fewer' : `Show all ${n} employees`}
  </button>
)
