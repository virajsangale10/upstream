// The Narrator turns structured findings into plain English. Today: templates. Later: an LLM behind the same
// interface. The engine decides; the Narrator only explains. It never changes severity or pay.
import type { Employee, Finding, Justification, PayChange } from '../domain/types'
import { ruleById } from '../rules/packs'

export interface Narration {
  title: string
  explanation: string
  fix: string
  citation: string
  /** Short chip label, e.g. "2023/970 Art.10". */
  short: string
  sourceUrl: string
}

/** Rich text: plain runs plus emphasised figures (rendered in the display serif). */
export type Segment = { t: string; em?: boolean; accent?: boolean }

export interface AssistantContext {
  change: PayChange
  findings: Finding[]
  cap: number | null // highest pay keeping the gap < 5%, when the trigger fires
  capGap: number | null
}

export interface Narrator {
  explain(f: Finding, e: Employee): Narration
  sendBackMessage(findings: Finding[], e: Employee, owner: string): string
  assistantSummary(ctx: AssistantContext): { lead: Segment[]; note: string }
  draftJustification(e: Employee, reason: Justification['reason']): string
  answer(question: string, ctx: AssistantContext): string
  radarSummary(r: RadarFacts): string[]
}

export type RadarFacts =
  | { kind: 'de_min_wage'; from: number; to: number; effective: string; affected: number; minijobsOver: number; limit: number }
  | { kind: 'eu_reports'; inScope: number; total: number; firstReport: string; overUnjustified: number }
  | { kind: 'in_codes'; affected: number; total: number }

const NUM_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty']
const num = (n: number) => NUM_WORDS[n] ?? String(n)

export const eur = (n: number) => `€${n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
const pct = (n: unknown) => (typeof n === 'number' ? `${Math.abs(n).toFixed(1)}%` : 'n/a')
const fmtDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

type T = (f: Finding, e: Employee) => Omit<Narration, 'citation' | 'sourceUrl' | 'short'>

const SHORT: Record<string, string> = {
  EU_PTD_ART10: '2023/970 Art.10', DE_MIN_WAGE: 'MiLoG', DE_MIN_WAGE_NEXT: 'upcoming', DE_MINIJOB_LIMIT: 'SGB IV §8',
  ES_EXTRA_PAYMENTS: 'ET Art.31', ES_PRORRATEO: 'ET Art.31', IN_WAGES_50: 'Code on Wages', IN_PF_CEILING: 'rules pending', INT_RAISE_BAND: 'internal',
}

const who = (before: unknown) => (typeof before === 'number' && before < 0 ? ' (women paid more)' : '')

const TEMPLATES: Record<string, T> = {
  EU_PTD_ART10: (f) => {
    const { category, before, after, threshold, nM, nF } = f.facts
    const [c, l] = String(category).split(':')
    if (f.facts.insufficientData) return { title: `Pay gap: ${l} ${c}`, explanation: `Not enough data to compute a gap in ${l} (${nM} men, ${nF} women).`, fix: '' }
    if (f.severity === 'warning')
      return {
        title: `Gender pay gap in ${l} crosses ${threshold}%`,
        explanation: `This change widens the gender pay gap in ${l} ${c} from ${pct(before)} to ${pct(after)}${who(after)}, at or above the ${threshold}% joint-assessment threshold.`,
        fix: 'Record an objective, gender-neutral justification, or adjust the amount so the gap stays under 5%.',
      }
    if (f.facts.alreadyAbove)
      return { title: `Gap in ${l} already above ${threshold}%`, explanation: `Gap in ${l} is ${pct(after)} (was ${pct(before)}). This change does not widen it.`, fix: 'The category needs a justification or remedy within 6 months (see Pay-Gap Readiness).' }
    return { title: `Pay gap in ${l} stays under ${threshold}%`, explanation: `Gap in ${l} moves from ${pct(before)} to ${pct(after)}${who(after)}.`, fix: '' }
  },
  DE_MIN_WAGE: (f) => {
    const { hourly, min, date, missingHours, shortfallAnnual } = f.facts
    if (missingHours) return { title: 'Minimum wage: hours missing', explanation: 'Contracted hours are missing, so the hourly rate cannot be checked.', fix: 'Add weekly contracted hours.' }
    return f.severity === 'block'
      ? { title: `Below minimum wage ${eur(Number(min))}/h`, explanation: `Hourly rate ${eur(Number(hourly))} is below the ${eur(Number(min))}/h minimum in force on ${fmtDate(String(date))}.`, fix: `Raise annual pay by at least ${eur(Number(shortfallAnnual))}, or correct the contracted hours.` }
      : { title: `Minimum wage ${eur(Number(min))}/h`, explanation: `Passes on ${fmtDate(String(date))}. Hourly rate ${eur(Number(hourly))}.`, fix: '' }
  },
  DE_MIN_WAGE_NEXT: (f) => {
    const { hourly, next, effectiveFrom, requiredAnnual } = f.facts
    return f.severity === 'warning'
      ? { title: `Below ${fmtDate(String(effectiveFrom))} rate ${eur(Number(next))}/h`, explanation: `Minimum wage rises to ${eur(Number(next))}/h on ${fmtDate(String(effectiveFrom))}. At ${eur(Number(hourly))}/h this employee will fall below it.`, fix: `Plan a raise to at least ${eur(Number(requiredAnnual))}/year from ${fmtDate(String(effectiveFrom))}.` }
      : { title: `Rate on ${fmtDate(String(effectiveFrom))} ${eur(Number(next))}/h`, explanation: `Passes. No impact for this employee.`, fix: '' }
  },
  DE_MINIJOB_LIMIT: (f) =>
    f.severity === 'warning'
      ? { title: `Minijob above ${eur(Number(f.facts.limit))}/month`, explanation: `Monthly pay ${eur(Number(f.facts.monthly))} is above the ${eur(Number(f.facts.limit))} minijob limit. The job would be reclassified as regular employment with full social contributions.`, fix: 'Reduce pay or hours to stay within the limit, or move the employee to a standard contract.' }
      : { title: `Minijob limit ${eur(Number(f.facts.limit))}/month`, explanation: `Passes. Monthly pay ${eur(Number(f.facts.monthly))}.`, fix: '' },
  ES_EXTRA_PAYMENTS: (f) =>
    f.severity === 'block'
      ? { title: '12 payments, no extra payments', explanation: `Set up with ${f.facts.payments} payments and no extras. Art. 31 gives two extra payments a year.`, fix: 'Switch to 14 payments, or 12 prorated payments if the collective agreement allows prorrateo.' }
      : { title: 'Two extra payments (14 payments)', explanation: 'Passes. 12 monthly payments + 2 extras.', fix: '' },
  ES_PRORRATEO: (f) =>
    f.severity === 'block'
      ? { title: 'Prorrateo not allowed by agreement', explanation: `Extras are spread over 12 months, but "${f.facts.agreement}" does not allow it. This cannot be a unilateral company decision.`, fix: 'Switch to 14 payments (extras paid separately).' }
      : { title: 'Prorrateo allowed by agreement', explanation: `Extras spread over 12 months, allowed by "${f.facts.agreement}".`, fix: '' },
  IN_WAGES_50: (f) => {
    const { wagesPct, threshold, currentBase, statutoryBase } = f.facts
    return f.severity === 'warning'
      ? { title: `Basic + DA below ${threshold}% of CTC`, explanation: `Basic + DA + retaining allowance is ${pct(wagesPct)} of CTC. For gratuity, overtime and notice, the statutory wage base is recalculated from ${inr(Number(currentBase))} to ${inr(Number(statutoryBase))}/year.`, fix: 'Restructure so basic + DA ≥ 50% of CTC, or budget for the higher statutory base. Restructuring is disputed; check with counsel.' }
      : { title: `Wages ≥ ${threshold}% of CTC`, explanation: `Passes. Basic + DA is ${pct(wagesPct)} of CTC.`, fix: '' }
  },
  IN_PF_CEILING: (f) => ({
    title: 'PF impact (rules pending)',
    explanation: `On the wider wage base, employer PF goes from ${inr(Number(f.facts.pfBefore))} to ${inr(Number(f.facts.pfAfter))}/month (12%, ${inr(Number(f.facts.ceiling))} ceiling). Ceiling change not confirmed.`,
    fix: 'No action yet. Re-check when the implementing rules are notified.',
  }),
  INT_RAISE_BAND: (f) =>
    f.severity === 'warning'
      ? { title: `Raise above ${f.facts.band}% band`, explanation: `This raise is ${pct(f.facts.pct)}, above the ${f.facts.band}% band in Northwind pay policy.`, fix: 'Get a second approval from Total Rewards, or reduce the raise.' }
      : { title: `Raise within ${f.facts.band}% band`, explanation: `Raise is ${pct(f.facts.pct)}.`, fix: '' },
}

export class TemplateNarrator implements Narrator {
  explain(f: Finding, e: Employee): Narration {
    const short = SHORT[f.ruleId] ?? f.ruleId
    if (f.ruleId.startsWith('INT_')) return { ...TEMPLATES[f.ruleId](f, e), citation: 'Northwind pay policy (internal, not law)', short, sourceUrl: '' }
    const rule = ruleById(f.ruleId === 'DE_MIN_WAGE_NEXT' ? 'DE_MIN_WAGE' : f.ruleId)
    const t = TEMPLATES[f.ruleId]
    const base = t ? t(f, e) : { title: rule.name, explanation: JSON.stringify(f.facts), fix: '' }
    return { ...base, citation: rule.law, short, sourceUrl: rule.sourceUrl }
  }

  sendBackMessage(findings: Finding[], e: Employee, owner: string): string {
    const firstName = owner.split(' ')[0]
    const lines = findings
      .filter((f) => f.severity === 'block' || f.severity === 'warning')
      .map((f) => {
        const n = this.explain(f, e)
        return `• ${n.title}: ${n.explanation}\n  Fix: ${n.fix} (${n.citation})`
      })
    return `Hi ${firstName},\n\nThe pay change you entered for ${e.name} (${e.role}, ${e.level}) needs a fix before it can go to payroll:\n\n${lines.join('\n\n')}\n\nUpdate the change in Upstream and the checks will re-run.\n\nThanks,\nPayroll team`
  }

  assistantSummary({ change, findings, cap, capGap }: AssistantContext) {
    const e = change.employee
    const blocks = findings.filter((f) => f.severity === 'block')
    if (blocks.length) {
      const n = this.explain(blocks[0], e)
      return { lead: [{ t: 'This change is ' }, { t: 'blocked', em: true, accent: true }, { t: `: ${n.explanation}` }], note: `Fix: ${n.fix}` }
    }
    const gap = findings.find((f) => f.ruleId === 'EU_PTD_ART10')
    if (gap?.severity === 'warning' && cap !== null) {
      const [, l] = String(gap.facts.category).split(':')
      return {
        lead: [{ t: 'Capping the raise at ' }, { t: eur(cap), em: true }, { t: ` keeps the ${l} gap at ` }, { t: pct(capGap), em: true, accent: true }, { t: `, below the ${gap.facts.threshold}% Art. 10 joint-assessment threshold.` }],
        note: `If you proceed at ${eur(change.newAnnualPay)}, store an objective, gender-neutral justification for Art. 7 audit readiness.`,
      }
    }
    const warn = findings.find((f) => f.severity === 'warning')
    if (warn) {
      const n = this.explain(warn, e)
      return { lead: [{ t: n.explanation }], note: n.fix }
    }
    return { lead: [{ t: 'All checks pass. ' }, { t: 'Ready to approve', em: true, accent: true }, { t: '.' }], note: 'No justification needed. The approval is logged with the checks that ran.' }
  }

  draftJustification(e: Employee, reason: Justification['reason']): string {
    const first = e.name.split(' ')[0]
    const d: Record<Justification['reason'], string> = {
      performance: `Adjustment reflects ${e.name}'s 2026 Exceeds Expectations rating, assessed with the same gender-neutral performance framework used for all ${e.level} roles.`,
      market: `Adjustment aligns ${first}'s pay with the market median for ${e.role} (${e.level}) in ${e.city}, using the benchmark applied to all ${e.level} roles.`,
      scope: `Adjustment reflects expanded scope: ${first} now owns platform architecture across core ${e.city} engineering teams, documented in the role profile.`,
      tenure: `Adjustment applies the tenure step in Northwind pay policy, applied equally to all ${e.level} employees.`,
    }
    return d[reason]
  }

  answer(question: string, ctx: AssistantContext): string {
    const q = question.toLowerCase()
    const gap = ctx.findings.find((f) => f.ruleId === 'EU_PTD_ART10')
    if (/under|below|keep|cap|max/.test(q) && ctx.cap !== null) return `Up to ${eur(ctx.cap)}/year keeps the gap at ${pct(ctx.capGap)}, under ${gap?.facts.threshold ?? 5}%.`
    if (/why|explain|what/.test(q)) {
      const top = ctx.findings.find((f) => f.severity === 'block' || f.severity === 'warning')
      return top ? this.explain(top, ctx.change.employee).explanation : 'Nothing is open: every check passed.'
    }
    return 'I can explain a finding or work out the highest amount that keeps the pay gap under 5%. (Template answers for now; an LLM narrator plugs in behind the same interface.)'
  }

  radarSummary(r: RadarFacts): string[] {
    if (r.kind === 'de_min_wage')
      return [
        `Germany's statutory minimum wage rises from ${eur(r.from)}/h to ${eur(r.to)}/h on ${fmtDate(r.effective)}. ${num(r.affected)} employees currently below the new floor need base-pay adjustments before the January payroll run.`,
        ...(r.minijobsOver
          ? [`${num(r.minijobsOver)} minijob contract${r.minijobsOver > 1 ? 's' : ''} would cross the ${eur(r.limit)} monthly earnings limit at ${eur(r.to)}/h. Either reduce weekly hours or move them to a regular contract. (The limit is tied to the minimum wage; its 2027 value is not in this rule pack yet.)`]
          : []),
      ]
    if (r.kind === 'eu_reports')
      return [
        `Under Art. 9, employers with 150+ workers publish their first gender pay-gap report by ${fmtDate(r.firstReport)} (250+: annually; 150–249: every 3 years). ${num(r.inScope)} of ${r.total} Northwind EU entities ${r.inScope === 1 ? 'is' : 'are'} in scope for 2027.`,
        r.overUnjustified
          ? `${num(r.overUnjustified)} job-level categor${r.overUnjustified === 1 ? 'y has' : 'ies have'} a gap of 5% or more with no recorded justification. Unjustified gaps not remedied within 6 months trigger a joint pay assessment (Art. 10).`
          : 'Every category at or above 5% has a recorded justification.',
      ]
    return [
      `India's labour codes were notified on 21 Nov 2025, but the detailed implementing rules are still pending. Under the Code on Wages, basic + DA + retaining allowance count as at least 50% of remuneration for statutory calculations.`,
      `${num(r.affected)} of ${r.total} India employees have basic + DA below 50% of CTC, so their gratuity and notice base would be recalculated upward. The ₹15,000 PF ceiling has no confirmed change.`,
    ]
  }
}

export const narrator: Narrator = new TemplateNarrator()
