// Rule book. Figma: 13:1641. Every row comes from src/rules/packs.ts.
import { useState } from 'react'
import { ArrowRight, CircleCheck, Clock, Search } from 'lucide-react'
import { AS_OF, RULES, versionAt, type Jurisdiction, type Rule, type RuleVersion } from '../rules/packs'
import { cn, COUNTRY_NAME, fmtDate } from '../lib'
import { useStore } from '../state/store'
import { More, MoreGroup, PageHeader, Pill, Shell } from '../components/ui'

const ORDER: Jurisdiction[] = ['DE', 'EU', 'ES', 'IN', 'NL']
const name = (j: Jurisdiction) => (j === 'EU' ? 'EU' : COUNTRY_NAME[j])
/** Plain names and one-line summaries. The legal wording stays in the opened row. */
const PLAIN: Record<string, [string, string]> = {
  EU_PTD_ART10: ['Pay gap that needs a reason', 'A gap this big in one job group needs a fair reason.'],
  EU_PTD_ART10_REMEDY: ['Time to fix a gap', 'After that, a formal pay review follows.'],
  EU_PTD_ART9_250: ['Pay-gap report, 250 people or more', 'First report by 7 June 2027.'],
  EU_PTD_ART9_150: ['Pay-gap report, 150 to 249 people', 'First report by 7 June 2027.'],
  EU_PTD_ART9_100: ['Pay-gap report, 100 to 149 people', 'First report by 7 June 2031.'],
  EU_PTD_ART7: ['Right to ask about pay', 'Workers can ask how their pay compares.'],
  DE_MIN_WAGE: ['Minimum wage', 'Yearly pay divided by hours must not be below this.'],
  DE_MINIJOB_LIMIT: ['Minijob limit', 'Above this it counts as a regular job.'],
  ES_EXTRA_PAYMENTS: ['Extra payments', 'Two more payments a year, one at Christmas.'],
  ES_PRORRATEO: ['Spreading them over 12 months', 'The company cannot decide this alone.'],
  IN_WAGES_50: ['Basic pay share', 'Basic pay counts as at least half of total pay.'],
  IN_PF_CEILING: ['Pension fund ceiling', 'The employer pays 12%, up to this amount.'],
}

function fmtValue(v: RuleVersion): string {
  if (typeof v.value === 'string') return v.value.replace('Only if agreement allows', 'Only if the collective agreement allows it').replace('All employers', 'Every company')
  if (v.unit === '€/hour') return `€${v.value.toFixed(2)} an hour`
  if (v.unit === '€/month') return `€${v.value} a month`
  if (v.unit === '₹/month') return `₹${v.value.toLocaleString('en-IN')} a month`
  if (v.unit === 'extra payments / year') return `${v.value} a year`
  if (v.unit === 'months') return `${v.value} months`
  return v.unit.startsWith('%') ? `${v.value}%` : `${v.value} ${v.unit}`
}

/** Shown when details are on, or when a search finds them. */
const EXTRA = ['EU_PTD_ART9_250', 'EU_PTD_ART9_150', 'EU_PTD_ART9_100', 'IN_PF_CEILING']
const usedIn = (r: Rule) => [...new Set(r.usedBy.map((u) => u.split(':')[0].replace('Pay Change Check', 'Pay changes').replace('Rule-Change Radar', 'Law changes').replace('Pay-Gap Readiness', 'Pay gaps')))].join(', ')

export default function RulePacks() {
  const { detailed } = useStore()
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<Jurisdiction | 'all'>('all')
  const match = (r: Rule) => `${(PLAIN[r.id] ?? []).join(' ')} ${r.name} ${r.law} ${r.explanation} ${name(r.country)}`.toLowerCase().includes(q.trim().toLowerCase())
  const groups = ORDER.filter((j) => tab === 'all' || tab === j)
    .map((j) => ({ j, rules: RULES.filter((r) => r.country === j && match(r) && (detailed || q.trim() || !EXTRA.includes(r.id))) }))
    .filter((x) => x.rules.length || (x.j === 'NL' && !q.trim()))
  return (
    <Shell>
      <PageHeader title="Every rule we check" sub="Real laws with a source. Last checked 28 Nov 2026. This is not legal advice." />
      <section className="flex flex-col gap-4">
        <label className="relative">
          <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-ink-2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search rules" placeholder="Search, for example: minimum wage" className="h-12 w-full rounded-xl border border-line bg-white pr-4 pl-11 placeholder:text-ink-2" />
        </label>
        <div className="flex flex-wrap gap-2">
          {(['all', 'EU', 'DE', 'ES', 'IN', 'NL'] as const).map((j) => (
            <Pill key={j} on={tab === j} onClick={() => setTab(j)}>
              {j === 'all' ? 'All' : name(j)}
            </Pill>
          ))}
        </div>
      </section>
      {groups.map(({ j, rules }, i) => (
        <section key={j} data-tour={i === 0 ? 'rules' : undefined} className="flex flex-col gap-2 sm:mt-2">
          <h2 className="text-[18px] leading-6 font-semibold">{name(j)}</h2>
          <MoreGroup>
            {rules.length ? rules.map((r) => <Row key={r.id} r={r} open={r.id === 'DE_MIN_WAGE'} />) : <p className="px-6 py-4 text-[14px] text-ink-2">No rules of its own here yet. EU rules apply.</p>}
          </MoreGroup>
        </section>
      ))}
      {!groups.length && <p className="rounded-xl border border-line bg-white px-6 py-8 text-center text-ink-2">No rule matches "{q}".</p>}
    </Shell>
  )
}

function Row({ r, open }: { r: Rule; open: boolean }) {
  const { detailed } = useStore()
  const v = versionAt(r.id, AS_OF) ?? r.versions[0]
  const [label, sum] = PLAIN[r.id] ?? [r.name, r.explanation]
  const pending = v.status === 'notified_rules_pending'
  const upcoming = v.effectiveFrom > AS_OF
  return (
    <More
      open={open}
      title={
        <span className="grid grid-cols-1 items-center gap-x-4 gap-y-1 md:grid-cols-[1.15fr_0.9fr_1.1fr_150px]">
          <span>{label}</span>
          <span className="text-[14px] leading-5 font-normal">{fmtValue(v)}</span>
          <span className="text-[14px] leading-5 font-normal text-ink-2">{sum}</span>
          <span className={cn('inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-0.5 text-[13px] leading-[18px] font-medium md:justify-self-end', pending || upcoming ? 'bg-amber-bg text-amber' : 'bg-brand-soft text-brand')}>{pending || upcoming ? <Clock size={14} /> : <CircleCheck size={14} />}
            {pending ? 'Rules not final' : upcoming ? 'Coming' : 'In force'}</span>
        </span>
      }
    >
      <div className="flex flex-col gap-3">
        <p>{detailed ? r.explanation : sum}</p>
        <ol className="flex flex-col gap-3 rounded-lg border border-line bg-white px-4 py-3 sm:flex-row sm:flex-wrap">
          {r.versions.map((x, i) => (
            <li key={x.effectiveFrom} className="flex items-center gap-2">
              {i > 0 && <ArrowRight size={15} className="text-ink-2" />}
              <span className={cn('size-2 shrink-0 rounded-full', x === v && !upcoming ? 'bg-brand' : 'bg-amber')} />
              <span className={cn(x === v && 'font-semibold')}>{fmtValue(x)} {x.effectiveFrom > AS_OF ? 'from' : 'since'} {fmtDate(x.effectiveFrom)}</span>
              <span className={cn('rounded-full px-2 text-[13px] leading-[22px] font-medium', x.effectiveFrom > AS_OF ? 'bg-amber-bg text-amber' : 'bg-brand-soft text-brand')}>{x.effectiveFrom > AS_OF ? 'Coming' : x === v ? 'Now' : 'Old'}</span>
            </li>
          ))}
        </ol>
        {detailed && r.versions.map((x) => x.note && <p key={x.note} className="text-ink-2">{x.note}</p>)}
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <span className="mr-auto font-medium text-ink-2">Used in: {usedIn(r)}.</span>
          <span className="font-mono text-ink-2">{r.law}</span>
          <a href={r.sourceUrl} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">
            Read the source
          </a>
        </p>
      </div>
    </More>
  )
}
