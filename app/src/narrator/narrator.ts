// The Narrator turns structured findings into plain English. Today: templates. Later: an LLM behind the same
// interface. The engine decides; the Narrator only explains. It never changes severity or pay, and it never
// invents facts: the evidence behind a reason is always typed by a person.
import type { Employee, Finding, Justification, PayChange } from '../domain/types'
import type { Fix } from '../engine/resolve'
import { COUNTRY_NAME, levelName } from '../lib'
import { ruleById } from '../rules/packs'

export interface Narration {
  title: string
  explanation: string
  fix: string
  citation: string
  sourceUrl: string
}

export interface Verdict {
  tone: 'stop' | 'warn' | 'ok'
  title: string
  text: string
}

export interface AssistantContext {
  change: PayChange
  findings: Finding[]
  open: Finding[]
  gapFix: Fix | null
}

export interface Narrator {
  explain(f: Finding): Narration
  verdict(open: Finding[], change: PayChange): Verdict
  option(fix: Fix): { title: string; detail: string; short?: string; log: string }
  acceptOption(ruleId: string): { title: string; detail: string }
  sendBackMessage(findings: Finding[], e: Employee, owner: string): string
  /** Asks for the fact behind a reason. */
  reasonPrompt(reason: Justification['reason']): { question: string; example: string }
  composeReason(who: string, reason: Justification['reason'], fact: string): string
  answer(question: string, ctx: AssistantContext): string
  radarSummary(r: RadarFacts): string[]
}

export type RadarFacts =
  | { kind: 'de_min_wage'; from: number; to: number; effective: string; affected: number; minijobsOver: number; limit: number }
  | { kind: 'eu_reports'; inScope: number; total: number; firstReport: string; overUnjustified: number }
  | { kind: 'in_codes'; affected: number; total: number }

export const eur = (n: number) => `€${n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
const cur = (n: number, c: 'EUR' | 'INR') => (c === 'INR' ? inr(n) : eur(n))
const pct = (n: unknown) => (typeof n === 'number' ? `${Math.abs(n).toFixed(1)}%` : 'n/a')
const fmtDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const people = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`
export const groupName = (key: string) => {
  const [c, l] = key.split(':')
  return `${levelName(l)} jobs in ${c === 'NL' ? 'the ' : ''}${COUNTRY_NAME[c as keyof typeof COUNTRY_NAME] ?? c}`
}

const TEMPLATES: Record<string, (f: Finding) => Omit<Narration, 'citation' | 'sourceUrl'>> = {
  EU_PTD_ART10: (f) => {
    const { category, before, after, threshold, nM, nF } = f.facts
    const g = groupName(String(category))
    if (f.facts.insufficientData) return { title: 'Pay gap: not enough people to compare', explanation: `${g[0].toUpperCase() + g.slice(1)}: ${nM} men and ${nF} women. You need at least one of each.`, fix: '' }
    if (f.severity === 'warning') {
      const ahead = Number(after) < 0 ? 'women earn more than men' : 'men earn more than women'
      return {
        title: `This pushes the pay gap to ${pct(after)}`,
        explanation: `In ${g}, ${ahead} on average. This change moves the gap ${before === null ? '' : `from ${pct(before)} `}to ${pct(after)}. At ${threshold}% or more, EU law expects a fair reason that has nothing to do with gender.`,
        fix: `Write down a fair reason, or change the amount so the gap stays under ${threshold}%.`,
      }
    }
    if (f.facts.alreadyAbove) return { title: `Pay gap is ${pct(after)}, but this does not make it worse`, explanation: `The gap in ${g} was already ${pct(before)}. This change does not widen it, so it can go ahead. The gap itself still needs a reason (see Pay gaps).`, fix: '' }
    return { title: `Pay gap stays under ${threshold}%`, explanation: `In ${g}, the gap goes from ${pct(before)} to ${pct(after)}.`, fix: '' }
  },
  DE_MIN_WAGE: (f) => {
    const { hourly, min, date, missingHours, shortfallAnnual } = f.facts
    if (missingHours) return { title: 'Weekly hours are missing', explanation: 'Without hours we cannot work out the hourly pay.', fix: 'Add the weekly hours.' }
    return f.severity === 'block'
      ? { title: 'This is below the legal minimum wage', explanation: `It works out to ${eur(Number(hourly))} an hour. On ${fmtDate(String(date))} the minimum in Germany is ${eur(Number(min))} an hour.`, fix: `Add at least ${eur(Number(shortfallAnnual))} a year, or correct the weekly hours.` }
      : { title: 'Above the minimum wage', explanation: `${eur(Number(hourly))} an hour. The minimum on ${fmtDate(String(date))} is ${eur(Number(min))}.`, fix: '' }
  },
  DE_MIN_WAGE_NEXT: (f) => {
    const { hourly, next, effectiveFrom, requiredAnnual } = f.facts
    const d = fmtDate(String(effectiveFrom))
    return f.severity === 'warning'
      ? { title: `Fine today, but too low from ${d}`, explanation: `The minimum wage rises to ${eur(Number(next))} an hour on ${d}. This pay is ${eur(Number(hourly))} an hour.`, fix: `Pay at least ${eur(Number(requiredAnnual))} a year from that date.` }
      : { title: `Still above the minimum wage after ${d}`, explanation: `The minimum rises to ${eur(Number(next))} an hour. This pay is already above it.`, fix: '' }
  },
  DE_MINIJOB_LIMIT: (f) =>
    f.severity === 'warning'
      ? { title: 'Too much pay for a minijob', explanation: `A German minijob can pay up to ${eur(Number(f.facts.limit))} a month. This is ${eur(Number(f.facts.monthly))}. Above the limit it counts as a regular job, with full social contributions.`, fix: 'Move to a regular contract, or cut the pay or hours.' }
      : { title: 'Within the minijob limit', explanation: `${eur(Number(f.facts.monthly))} a month. The limit is ${eur(Number(f.facts.limit))}.`, fix: '' },
  ES_EXTRA_PAYMENTS: (f) =>
    f.severity === 'block'
      ? { title: 'Two extra payments are missing', explanation: `This person is set up for ${f.facts.payments} payments a year. Spanish law gives two more, one of them at Christmas.`, fix: 'Switch to 14 payments a year.' }
      : { title: 'Gets both extra payments', explanation: '12 monthly payments plus 2 extra ones.', fix: '' },
  ES_PRORRATEO: (f) =>
    f.severity === 'block'
      ? { title: 'Extra payments cannot be spread out here', explanation: `The two extra payments are spread over 12 months. The collective agreement ("${f.facts.agreement}") does not allow that, and the company cannot decide it alone.`, fix: 'Switch to 14 separate payments.' }
      : { title: 'Spreading the extra payments is allowed', explanation: `The collective agreement ("${f.facts.agreement}") allows it.`, fix: '' },
  IN_WAGES_50: (f) => {
    const { wagesPct, threshold, currentBase, statutoryBase } = f.facts
    return f.severity === 'warning'
      ? {
          title: 'Basic pay is under half of total pay',
          explanation: `Basic pay is ${pct(wagesPct)} of the total. India counts at least ${threshold}% for things like end-of-service pay and overtime. Those would be worked out on ${inr(Number(statutoryBase))} a year instead of ${inr(Number(currentBase))}.`,
          fix: 'Raise basic pay to half of the total, or plan for the higher cost. Experts disagree on whether you must change it, so ask a lawyer.',
        }
      : { title: 'Basic pay is at least half of total pay', explanation: `Basic pay is ${pct(wagesPct)} of the total.`, fix: '' }
  },
  IN_PF_CEILING: (f) => ({
    title: 'Pension fund cost may change',
    explanation: `The employer's pension fund cost would go from ${inr(Number(f.facts.pfBefore))} to ${inr(Number(f.facts.pfAfter))} a month (12%, on at most ${inr(Number(f.facts.ceiling))}). The detailed rules are not final.`,
    fix: '',
  }),
  INT_RAISE_BAND: (f) =>
    f.severity === 'warning'
      ? { title: `A ${pct(f.facts.pct)} raise needs a second approval`, explanation: `Northwind's own policy (not a law) asks for a second approval above ${f.facts.band}%.`, fix: 'Get a second approval, or lower the raise.' }
      : { title: 'Raise is within company policy', explanation: `${pct(f.facts.pct)}. The limit is ${f.facts.band}%.`, fix: '' },
}

export class TemplateNarrator implements Narrator {
  explain(f: Finding): Narration {
    if (f.ruleId.startsWith('INT_')) return { ...TEMPLATES[f.ruleId](f), citation: 'Northwind pay policy (not a law)', sourceUrl: '' }
    const rule = ruleById(f.ruleId === 'DE_MIN_WAGE_NEXT' ? 'DE_MIN_WAGE' : f.ruleId)
    const base = TEMPLATES[f.ruleId]?.(f) ?? { title: rule.name, explanation: JSON.stringify(f.facts), fix: '' }
    return { ...base, citation: rule.law, sourceUrl: rule.sourceUrl }
  }

  verdict(open: Finding[], change: PayChange): Verdict {
    const n = open.length
    if (!n) return { tone: 'ok', title: 'Good to go', text: `Nothing is stopping this ${change.kind === 'raise' ? 'pay change' : 'offer'}. You can approve it.` }
    const title = n > 1 ? `${n} things to sort out` : this.explain(open[0]).title
    if (open.some((f) => f.severity === 'block')) return { tone: 'stop', title, text: 'It cannot be approved until you fix this. Pick a fix below, or send it back.' }
    return { tone: 'warn', title, text: `You can still approve it. First pick an option${n > 1 ? ' for each one' : ''} below.` }
  }

  option(fix: Fix) {
    const { change, ruleId } = fix
    const amount = cur(change.newAnnualPay, change.employee.currency)
    switch (fix.id) {
      case 'set_pay':
        return {
          title: `Change pay to ${amount} a year`,
          detail:
            ruleId === 'EU_PTD_ART10'
              ? `The gap becomes ${pct(fix.gapAfter)}. No written reason needed.`
              : ruleId === 'INT_RAISE_BAND'
                ? 'The most you can give without a second approval.'
                : 'The lowest amount that meets the minimum wage.',
          short: ruleId === 'EU_PTD_ART10' ? `Gap becomes ${pct(fix.gapAfter)}` : undefined,
          log: `changed pay to ${amount}`,
        }
      case 'regular_contract':
        return { title: 'Move to a regular contract', detail: 'Same pay. Full social contributions apply.', log: 'moved the job to a regular contract' }
      case 'fourteen_payments':
        return { title: 'Switch to 14 payments a year', detail: 'Same yearly total, paid in 12 monthly parts plus 2 extra ones.', log: 'switched to 14 payments a year' }
      case 'raise_basic':
        return { title: `Raise basic pay to ${cur(change.employee.in?.basic ?? 0, change.employee.currency)} a year`, detail: 'Total pay stays the same. Take-home pay can change, so tell the employee.', log: 'raised basic pay to half of total pay' }
    }
  }

  acceptOption(ruleId: string) {
    if (ruleId === 'INT_RAISE_BAND') return { title: 'I have a second approval', detail: 'Pick this only if Total Rewards has agreed to the raise.' }
    if (ruleId === 'DE_MIN_WAGE_NEXT') return { title: 'Go ahead now, raise it again later', detail: 'We note that pay must go up again before that date.' }
    if (ruleId === 'DE_MINIJOB_LIMIT') return { title: 'Go ahead as it is', detail: 'We note that payroll must treat it as a regular job.' }
    return { title: 'Go ahead as it is', detail: 'We note that you saw this and accept the higher cost.' }
  }

  sendBackMessage(findings: Finding[], e: Employee, owner: string): string {
    const lines = findings
      .filter((f) => f.severity === 'block' || f.severity === 'warning')
      .map((f) => {
        const n = this.explain(f)
        return `${n.title}. ${n.explanation}\n\nHow to fix it: ${n.fix[0].toLowerCase()}${n.fix.slice(1)}`
      })
    const body = lines.length ? `can't go to payroll yet:\n${lines.join('\n\n')}` : 'needs another look before it goes to payroll.'
    return `Hi ${owner.split(' ')[0]},\n\nThe pay change you entered for ${e.name} ${body}\n\nThanks,\nPayroll`
  }

  reasonPrompt(reason: Justification['reason']) {
    return {
      performance: { question: 'What rating or result, and for which period?', example: 'For example: rated "exceeds" in the 2026 review' },
      market: { question: 'Which market data did you use?', example: 'For example: 2026 salary survey, Berlin, senior engineers' },
      scope: { question: 'What extra responsibility is there?', example: 'For example: now leads the platform team of 5' },
      tenure: { question: 'How many years, and which pay step applies?', example: 'For example: 6 years, pay step 3' },
    }[reason]
  }

  composeReason(who: string, reason: Justification['reason'], fact: string): string {
    const lead = { performance: 'performance', market: 'market pay', scope: 'the size of the job', tenure: 'time in the job' }[reason]
    return `Pay for ${who} is based on ${lead}: ${fact.trim().replace(/[.\s]+$/, '')}. The same test applies to everyone in this group, whatever their gender.`
  }

  answer(question: string, { change, findings, open, gapFix }: AssistantContext): string {
    const q = question.toLowerCase()
    const gap = findings.find((f) => f.ruleId === 'EU_PTD_ART10')
    if (/most|max|highest|under|below|keep|cap/.test(q)) {
      if (gapFix) return `${cur(gapFix.change.newAnnualPay, change.employee.currency)} a year keeps the gap at ${pct(gapFix.gapAfter)}.`
      if (gap?.needsJustification) return 'No smaller raise keeps the gap under 5%. You would need a written reason.'
      return gap && !gap.facts.insufficientData ? `The gap is ${pct(gap.facts.after)} with this change, so the rule is not holding it back.` : 'The pay-gap rule does not apply here.'
    }
    if (/nothing|ignore|skip|happen/.test(q)) return 'If a gap of 5% or more has no fair reason and is not fixed within 6 months, the company must run a formal pay review with worker representatives.'
    if (/who|see|private/.test(q)) return 'The message we send back shows only the group gap. It never shows what a colleague earns.'
    if (/why|explain|what|problem/.test(q)) return open.length ? open.map((f) => this.explain(f).explanation).join(' ') : 'Nothing is open. Every check passed or has been settled.'
    return 'I can explain the problem, or work out the most you can pay while keeping the gap under 5%. (These are set answers for now, not live AI.)'
  }

  radarSummary(r: RadarFacts): string[] {
    if (r.kind === 'de_min_wage')
      return [
        `On ${fmtDate(r.effective)} the minimum wage goes from ${eur(r.from)} to ${eur(r.to)} an hour. ${people(r.affected)} would be paid less than that, so their pay must go up before the January payroll.`,
        ...(r.minijobsOver ? [`${people(r.minijobsOver)} with a minijob would go over the ${eur(r.limit)} monthly limit. They need fewer hours or a regular contract. (The limit follows the minimum wage, and its 2027 value is not in our rule book yet.)`] : []),
      ]
    if (r.kind === 'eu_reports')
      return [
        `Companies with 150 or more workers must publish their first pay-gap report by ${fmtDate(r.firstReport)}. Of our ${r.total} EU offices, ${r.inScope} must do this in 2027.`,
        r.overUnjustified ? `${r.overUnjustified} job group${r.overUnjustified === 1 ? ' has' : 's have'} a gap of 5% or more and no written reason.` : 'Every gap of 5% or more has a written reason.',
      ]
    return [
      'India brought in its new labour codes on 21 Nov 2025, but the detailed rules are not final. Basic pay counts as at least half of total pay for things like end-of-service pay.',
      `${r.affected} of ${r.total} people in India have basic pay below half, so their end-of-service pay would cost more.`,
    ]
  }
}

export const narrator: Narrator = new TemplateNarrator()
