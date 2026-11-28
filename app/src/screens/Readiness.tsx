// Pay-Gap Readiness: matches Figma frame "Pay-Gap Readiness" (UPSTREAM UI).
import { useMemo, useState } from 'react'
import { BadgeCheck, Printer, TriangleAlert, X } from 'lucide-react'
import { LEVELS } from '../domain/types'
import { allReadiness, type EntityReadiness } from '../engine/readiness'
import { GAP_TARGETS } from '../data/generate'
import { AS_OF } from '../rules/packs'
import { cn, fmtDate } from '../lib'
import { useStore } from '../state/store'
import { Card, MonoChip, PageHeader, TopNav } from '../components/ui'

const NAME = { DE: 'Germany', ES: 'Spain', NL: 'Netherlands', IN: 'India' } as const
const signed = (g: number | null) => (g === null ? 'n/a' : `${g < 0 ? '−' : ''}${Math.abs(g).toFixed(1)}%`)

export default function Readiness() {
  const { employees, justifications } = useStore()
  const ents = useMemo(() => allReadiness(employees, justifications, AS_OF), [employees, justifications])
  const [report, setReport] = useState(false)
  const over = ents.reduce((s, e) => s + e.over, 0)
  const justified = ents.reduce((s, e) => s + e.justified, 0)

  return (
    <div className="min-h-screen bg-canvas">
      <TopNav chip="2023/970 · Art. 7–10" />
      <main className="mx-auto flex max-w-[1280px] flex-col gap-6 px-6 pt-8 pb-24">
        <PageHeader title="Pay-Gap Readiness" sub="EU Pay Transparency Directive · Entity-level readiness and joint-assessment exposure." />

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {ents.map((e) => (
            <Card key={e.country} className="flex items-center justify-between gap-3 p-[17px]">
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-[13px] leading-[18px] font-semibold">{NAME[e.country]}</h2>
                  <MonoChip>{e.headcount} employees</MonoChip>
                </div>
                <p className="text-[13px] leading-[18px] text-ink-2">{bandText(e)}</p>
                <p className="flex items-baseline gap-2 pt-1">
                  <span className="display text-[22px] leading-[28px]">{signed(e.overallGap)}</span>
                  <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">overall gap</span>
                </p>
              </div>
              <Ring pct={e.score} title={`Readiness ${e.score}%: average of gender-data coverage (${e.coveragePct.toFixed(0)}%) and share of ≥5% gaps justified (${e.justified}/${e.over})`} />
            </Card>
          ))}
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <Card className="overflow-hidden lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 pt-4 pb-[17px]">
              <h2 className="display text-[28px] leading-[34px]">Pay-gap heatmap by level</h2>
              <MonoChip>5% · Art. 10 trigger</MonoChip>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] leading-[18px]">
                <thead className="border-b border-line bg-subtle">
                  <tr>
                    <th className="py-2.5 pr-3 pl-5 text-left font-medium text-ink-2">Job level</th>
                    {ents.map((e) => (
                      <th key={e.country} className="px-4 py-2.5 text-left font-medium text-ink-2">
                        {NAME[e.country]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {LEVELS.map((l, i) => (
                    <tr key={l} className={cn(i > 0 && 'border-t border-line')}>
                      <td className="py-3.5 pr-3 pl-5 font-mono text-[11px] font-medium">{l}</td>
                      {ents.map((e) => {
                        const c = e.cells.find((x) => x.level === l)!
                        return (
                          <td
                            key={e.country}
                            title={c.overThreshold ? (c.justified ? 'Justified: objective reason on record' : 'Not justified: remedy within 6 months or a joint pay assessment follows') : `${c.n} employees`}
                            className={cn('px-4 py-3.5', c.overThreshold ? 'bg-amber-bg/60 font-semibold text-amber-ink' : 'text-ink-2')}
                          >
                            <span className="flex items-center gap-2">
                              {signed(c.gapPct)}
                              {c.overThreshold && (c.justified ? <BadgeCheck size={13} className="text-brand" /> : <TriangleAlert size={13} className="text-amber-text" />)}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-5 border-t border-line bg-subtle px-5 pt-[13px] pb-3 text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">
              <span className="flex items-center gap-1.5">
                <BadgeCheck size={13} className="text-brand" /> ≥ 5% Justified
              </span>
              <span className="flex items-center gap-1.5">
                <TriangleAlert size={13} className="text-amber-text" /> ≥ 5% Not justified
              </span>
              <span className="text-ink-3">Mean hourly gap, (M − F) ÷ M. Negative = women paid more.</span>
            </div>
          </Card>

          <aside className="flex flex-col gap-3 lg:col-span-4">
            <Card className="flex flex-col gap-4 p-[21px]">
              <h2 className="display border-b border-line pb-[13px] text-[28px] leading-[34px]">Art. 9 summary</h2>
              <dl className="flex flex-col gap-3 text-[13px] leading-[18px] text-ink-2">
                <Row term="Gaps over 5%" v={over} />
                <Row term="Justified" v={justified} cls="text-brand" />
                <Row term="Need action within 6 months" v={over - justified} cls="text-amber-text" />
              </dl>
              <button onClick={() => setReport(true)} className="w-full rounded-lg bg-brand px-4 py-2.5 text-[13px] leading-[18px] font-medium text-white hover:bg-[#004a44]">
                Generate mock Art. 9 report
              </button>
            </Card>
            <p className="px-1 text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">
              Synthetic data calibrated to ≈ Eurostat national unadjusted gaps (DE {GAP_TARGETS.DE}%, ES {GAP_TARGETS.ES}%, NL {GAP_TARGETS.NL}%).
            </p>
          </aside>
        </div>
      </main>
      {report && <ReportModal ents={ents} onClose={() => setReport(false)} />}
    </div>
  )
}

function bandText(e: EntityReadiness) {
  if (!e.band.firstReport) return e.band.label
  const y = e.band.firstReport.slice(0, 4)
  return e.band.ruleId === 'EU_PTD_ART9_250' ? `Report annually from ${y}` : e.band.ruleId === 'EU_PTD_ART9_150' ? `Report every 3 years from ${y}` : `First report ${y}`
}

const Row = ({ term, v, cls }: { term: string; v: number; cls?: string }) => (
  <div className="flex items-center justify-between">
    <dt>{term}</dt>
    <dd className={cn('display text-[22px] leading-[28px] text-ink', cls)}>{v}</dd>
  </div>
)

function Ring({ pct, title }: { pct: number; title: string }) {
  const r = 28
  const c = 2 * Math.PI * r
  return (
    <div className="relative size-16 shrink-0" title={title}>
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#e5e9e7" strokeWidth="4" />
        <circle cx="32" cy="32" r={r} fill="none" stroke="#005c55" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
      </svg>
      <span className="display absolute inset-0 grid place-items-center text-[22px] leading-[28px]">{pct}%</span>
    </div>
  )
}

function ReportModal({ ents, onClose }: { ents: EntityReadiness[]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-ink/30 p-4 print:static print:bg-white print:p-0" onClick={onClose}>
      <div className="my-8 w-full max-w-3xl rounded-2xl border border-line bg-white p-6 print:my-0 print:border-0" onClick={(ev) => ev.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="display text-[28px] leading-[34px]">Mock Art. 9 pay-gap report</h2>
            <p className="mt-1 text-[13px] text-ink-2">Northwind Labs · as of {fmtDate(AS_OF)} · Directive (EU) 2023/970 Art. 9(1) · synthetic data, not a filing</p>
          </div>
          <div className="flex gap-2 print:hidden">
            <button onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-subtle">
              <Printer size={14} /> Print
            </button>
            <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-subtle">
              <X size={16} />
            </button>
          </div>
        </div>
        {ents.map((e) => (
          <section key={e.country} className="border-b border-line py-4 last:border-0">
            <div className="mb-2 flex items-center gap-2">
              <h3 className="text-[14px] font-semibold">Northwind Labs {e.country}</h3>
              <MonoChip>{e.headcount} workers</MonoChip>
              <MonoChip>{bandText(e)}</MonoChip>
            </div>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-[13px] text-ink-2 sm:grid-cols-2">
              <Item k="(a) Mean gender pay gap" v={signed(e.overallGap)} />
              <Item k="(c) Median gender pay gap" v={signed(e.medianGap)} />
              <Item k="(b, d, e) Variable pay indicators" v="n/a (no variable pay in demo data)" />
              <Item k="Gender data coverage" v={`${e.coveragePct.toFixed(0)}%`} />
              <Item k="(f) Women per pay quartile, low → high" v={e.quartiles.map((q) => `${q.femalePct.toFixed(0)}%`).join(' · ')} />
              <Item k="(g) Categories with gap ≥ 5%" v={e.cells.filter((c) => c.overThreshold).map((c) => `${c.level} ${signed(c.gapPct)}${c.justified ? ' (justified)' : ''}`).join(', ') || 'none'} />
            </dl>
          </section>
        ))}
        <p className="pt-3 text-[12px] text-ink-3">Categories of workers = entity × job level. Gaps on gross hourly pay. Every justification is stored as evidence for Art. 7 information requests.</p>
      </div>
    </div>
  )
}

const Item = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-3">
    <dt>{k}</dt>
    <dd className="text-right font-medium text-ink">{v}</dd>
  </div>
)
