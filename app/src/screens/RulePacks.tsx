// Rule Packs: matches Figma frame "Rule Packs" (UPSTREAM UI). Every row comes from src/rules/packs.ts.
import { useState } from 'react'
import { ExternalLink, Link2, X } from 'lucide-react'
import { AS_OF, RULES, type Jurisdiction, type Rule, type RuleVersion } from '../rules/packs'
import { cn, fmtDate } from '../lib'
import { Card, MonoChip, PageHeader, TopNav } from '../components/ui'

const TABS: [Jurisdiction, string][] = [
  ['EU', 'EU'],
  ['DE', 'Germany'],
  ['ES', 'Spain'],
  ['IN', 'India'],
  ['NL', 'Netherlands'],
]

export function fmtValue(v: RuleVersion): string {
  if (typeof v.value === 'string') return v.value
  switch (v.unit) {
    case '€/hour':
      return `€${v.value.toFixed(2)}/h`
    case '€/month':
      return `€${v.value}/month`
    case '₹/month':
      return `₹${v.value.toLocaleString('en-IN')}/month`
    case 'extra payments / year':
      return `${v.value} per year`
    case 'months':
      return `${v.value} months`
    default:
      return v.unit.startsWith('%') ? `${v.value}%` : `${v.value} ${v.unit}`
  }
}

function Status({ v }: { v: RuleVersion }) {
  const [cls, label] =
    v.status === 'notified_rules_pending'
      ? ['bg-amber-bg text-amber-ink', 'Notified · rules pending']
      : v.effectiveFrom > AS_OF
        ? ['bg-[#e0f2fe] text-[#0c4a6e]', 'Upcoming']
        : ['bg-[#dcfce7] text-[#14532d]', 'In force']
  return <span className={cn('rounded-full px-2 py-0.5 text-[12px] leading-4 font-medium tracking-[0.1px] whitespace-nowrap', cls)}>{label}</span>
}

export default function RulePacks() {
  const [tab, setTab] = useState<Jurisdiction>('DE')
  const [sel, setSel] = useState<{ rule: Rule; v: RuleVersion } | null>(() => {
    const r = RULES.find((x) => x.id === 'DE_MIN_WAGE')!
    return { rule: r, v: r.versions[0] }
  })
  const rows = RULES.filter((r) => r.country === tab).flatMap((rule) => rule.versions.map((v) => ({ rule, v })))

  return (
    <div className="min-h-screen bg-canvas">
      <TopNav chip={`${TABS.length} jurisdictions`} />
      <main className="mx-auto flex max-w-[1280px] flex-col gap-6 px-6 pt-8 pb-24">
        <div className="flex flex-col gap-4">
          <PageHeader title="Rule Packs" sub="Statutory rules from real law, each with its effective date, status and source. Verified 28 Nov 2026 from secondary sources; not legal advice." />
          <div role="tablist" className="flex flex-wrap gap-1 border-b border-line pb-[9px]">
            {TABS.map(([j, label]) => (
              <button
                key={j}
                role="tab"
                aria-selected={tab === j}
                onClick={() => setTab(j)}
                className={cn('rounded-lg px-3 pt-2.5 pb-2 text-[13px] leading-[18px] font-medium', tab === j ? 'bg-brand text-white' : 'text-ink-2 hover:bg-chip')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <Card className="overflow-hidden lg:col-span-8">
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] leading-[18px]">
                <thead className="border-b border-line bg-subtle">
                  <tr className="text-ink-2">
                    <th className="py-2.5 pr-2 pl-4 text-left font-medium">Rule</th>
                    <th className="px-2 py-2.5 text-left font-medium">Value</th>
                    <th className="px-2 py-2.5 text-left font-medium whitespace-nowrap">Effective from</th>
                    <th className="px-2 py-2.5 text-left font-medium">Status</th>
                    <th className="px-2 py-2.5 text-center font-medium">Source</th>
                    <th className="py-2.5 pr-4 pl-2 text-right font-medium whitespace-nowrap">Last verified</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ rule, v }, i) => {
                    const on = sel?.rule.id === rule.id && sel.v === v
                    return (
                      <tr key={rule.id + v.effectiveFrom} onClick={() => setSel({ rule, v })} className={cn('cursor-pointer', i > 0 && 'border-t border-line', on ? 'bg-subtle' : 'hover:bg-subtle/60')}>
                        <td className="py-3.5 pr-2 pl-4">
                          <span className="flex items-center gap-2 font-semibold text-ink">
                            {rule.name}
                            <MonoChip className="px-1.5">{rule.country}</MonoChip>
                          </span>
                        </td>
                        <td className="px-2 py-3.5 whitespace-nowrap text-ink">{fmtValue(v)}</td>
                        <td className="px-2 py-3.5 whitespace-nowrap text-ink-2">{fmtDate(v.effectiveFrom)}</td>
                        <td className="px-2 py-3.5">
                          <Status v={v} />
                        </td>
                        <td className="px-2 py-3.5 text-center">
                          <a href={rule.sourceUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} aria-label={`View ${rule.sourceName} source`} className="inline-flex text-ink-2 hover:text-brand">
                            <Link2 size={14} />
                          </a>
                        </td>
                        <td className="py-3.5 pr-4 pl-2 text-right whitespace-nowrap text-ink-2">{fmtDate(rule.lastVerified)}</td>
                      </tr>
                    )
                  })}
                  {tab === 'NL' && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-ink-2">
                        No Netherlands-specific rules in this pack yet. The EU Pay Transparency Directive applies (see the EU tab); the Netherlands missed the 7 Jun 2026 transposition deadline, so checks use the directive text.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {sel && (
            <aside className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-[21px] shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.1),0px_4px_6px_-4px_rgba(0,0,0,0.1)] lg:col-span-4">
              <div className="flex items-start justify-between gap-3 border-b border-line pb-[13px]">
                <div className="flex flex-col gap-1">
                  <h2 className="display text-[28px] leading-[34px]">{sel.rule.name}</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <MonoChip className="whitespace-normal">
                      {sel.rule.country} · {sel.rule.law}
                    </MonoChip>
                    <span className="display text-[22px] leading-[28px] text-brand">{fmtValue(sel.v)}</span>
                  </div>
                </div>
                <button onClick={() => setSel(null)} aria-label="Close rule drawer" className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-subtle">
                  <X size={18} />
                </button>
              </div>
              <section className="flex flex-col gap-1">
                <h3 className="text-[13px] leading-[18px] font-semibold">Plain-English explanation</h3>
                <p className="text-[13px] leading-[21px] text-ink-2">{sel.rule.explanation}</p>
                {sel.v.note && <p className="text-[12px] leading-4 text-ink-3">{sel.v.note}</p>}
                <a href={sel.rule.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-brand hover:underline">
                  Source: {sel.rule.sourceName} <ExternalLink size={11} />
                </a>
              </section>
              <section className="flex flex-col gap-2">
                <h3 className="text-[13px] leading-[18px] font-semibold">Checks using this rule</h3>
                {sel.rule.usedBy.map((u) => (
                  <div key={u} className="flex items-center justify-between rounded-lg bg-subtle px-3 py-2 text-[13px] leading-[18px]">
                    {u}
                    <span className="font-mono text-[11px] text-ink-2">Active</span>
                  </div>
                ))}
              </section>
              <section className="flex flex-col gap-2 border-t border-line pt-[9px]">
                <h3 className="text-[13px] leading-[18px] font-semibold">Version history</h3>
                {[...sel.rule.versions].reverse().map((v, i, all) => (
                  <div key={v.effectiveFrom} className="flex items-center justify-between">
                    <span className={cn('font-mono text-[11px] leading-4 font-medium', v === sel.v ? 'text-ink' : 'text-ink-2')}>
                      v{all.length - i} · {fmtValue(v)}
                    </span>
                    <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">{fmtDate(v.effectiveFrom)}</span>
                  </div>
                ))}
              </section>
            </aside>
          )}
        </div>
      </main>
    </div>
  )
}
