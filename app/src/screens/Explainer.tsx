// "How it works": a plain-English explainer for someone seeing Upstream for the first time.
import type { ReactNode } from 'react'
import { AlertTriangle, ArrowDown, ArrowRight, BookOpen, Bot, CalendarClock, CheckCircle2, Cpu, Database, Scale, ShieldCheck, UserRound, XCircle } from 'lucide-react'
import { useStore, type Screen } from '../state/store'
import { Card, Shell } from '../components/ui'
import { cn } from '../lib'

export default function Explainer() {
  const { go, open } = useStore()
  return (
    <Shell narrow>
      <div className="flex flex-col gap-12">
        {/* 1. One sentence */}
        <header className="flex flex-col gap-3">
          <Eyebrow>How Upstream works · 5-minute read</Eyebrow>
          <h1 className="display text-[38px] leading-[44px]">Spell-check, but for pay changes.</h1>
          <p className="text-[16px] leading-[25px] text-ink-2">
            A spell-checker underlines a mistake <b className="text-ink">while you type</b>, not after you have printed the letter. Upstream does the same for salaries. When someone enters a raise, a job offer or a new hire, it checks the numbers against the law <b className="text-ink">right then</b>, and tells that person what is wrong and how to fix it.
          </p>
        </header>

        {/* 2. Problem */}
        <Section n="1" title="The problem: mistakes are found too late">
          <p>
            Every month a company runs <Term>payroll</Term>: it calculates and pays every employee's salary. The numbers come from many people. A manager types in a raise. A recruiter sends an offer. HR sets up a new hire.
          </p>
          <p>
            If one of them makes a mistake, nobody notices until the payroll team checks everything just before payday. They fix it in a rush. The person who made the mistake never hears about it, so <b className="text-ink">the same mistake happens again next month</b>.
          </p>
          <Timeline />
          <p className="text-[13px] text-ink-3">
            One survey by HiBob, which sells HR software, says 55% name repeat errors as their biggest headache. I have not checked this with payroll teams myself yet.
          </p>
        </Section>

        {/* 3. New law */}
        <Section n="2" title="Why now: a new EU law about equal pay">
          <p>
            Since June 2026, EU countries should have the <Term>EU Pay Transparency Directive</Term> in their own law. Many are late, so the exact rule still differs by country. In simple words: if men and women doing the same level of work are paid differently, the company must be able to explain why.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Fact big="5%" text="If the pay gap in a group of similar jobs reaches 5% and can't be explained, the company must do a formal pay review with workers' representatives (Article 10)." />
            <Fact big="June 2027" text="First reports for employers with 150 or more people (Article 9). From 100 people, 2031." />
            <Fact big="Every raise" text="A raise or offer can push a gap over the line. My guess is that few teams check this when the raise is decided." />
          </div>
          <p>
            The <Term>pay gap</Term> is simple maths: compare the average hourly pay of men and women in the same group. If men average €50/h and women €47/h, the gap is 6%.
          </p>
        </Section>

        {/* 4. Idea */}
        <Section n="3" title="The idea: check the change, not the payday">
          <p>Most payroll tools check the whole run at the end of the month. Upstream moves the check to the start, to the moment one person enters one change.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Compare
              bad
              title="Today"
              items={['Checked once, a few days before payday', 'Payroll team fixes it in a hurry', 'The person who made the error never learns', 'Pay-gap risk found once a year, in a report']}
            />
            <Compare
              title="With Upstream"
              items={['Checked the moment the change is entered', 'The person who entered it gets the fix', 'Days of time left before payroll runs', 'Pay-gap risk checked on every single raise']}
            />
          </div>
          <p>In product language this is called <Term>shift left</Term>: move the check earlier, where fixing it is cheap.</p>
        </Section>

        {/* 5. Example */}
        <Section n="4" title="An example you can click: Jonas's raise">
          <p>This is the story the app opens with. All people are made up.</p>
          <div className="flex flex-col gap-2">
            <Step who="Manager" icon={<UserRound size={15} />}>
              Tom, a manager in Germany, enters a raise for <b>Jonas Hartmann</b>, a warehouse worker: <Mono>€28,912 → €29,201</Mono> a year, up 1%, starting 1 Jan 2027.
            </Step>
            <Step who="Upstream checks" icon={<Cpu size={15} />}>
              <span className="flex flex-col gap-1">
                <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-[#15803d]" /> That is €14.04 an hour. Above today's minimum of €13.90: looks fine.</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-[#15803d]" /> Raise under 25%: no extra approval needed.</span>
                <span className="flex items-center gap-1.5"><AlertTriangle size={14} className="text-amber" /> But the raise starts on 1 Jan 2027, when the minimum is <Mono>€14.60</Mono>. It would be illegal on day one.</span>
              </span>
            </Step>
            <Step who="The rules offer a fix" icon={<Bot size={15} />}>
              Pay of <Mono>€30,368</Mono> a year is the lowest amount that meets the 2027 minimum for 40 hours a week.
            </Step>
            <Step who="A human decides" icon={<ShieldCheck size={15} />} last>
              Payroll applies the fix and approves, or sends it back to Tom. Upstream <b>never changes pay by itself</b>, and a legal minimum cannot be waved through.
            </Step>
          </div>
          <button onClick={() => open('PC-1042')} className="inline-flex w-fit items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#004a44]">
            Try Jonas's raise yourself <ArrowRight size={15} />
          </button>
          <p className="text-[13px] text-ink-3">
            A harder case is also in the list: Lena's raise, which moves a pay gap past 5%. That is not a reason to refuse it. You can explain it, or plan raises for the lower-paid group.
          </p>
        </Section>

        {/* 6. Inside */}
        <Section n="5" title="What happens inside (no code needed)">
          <div className="flex flex-col items-stretch gap-1.5">
            <Box icon={<UserRound size={15} />} title="1 · A pay change comes in" text="Who, how much, from when." />
            <Down />
            <Box icon={<BookOpen size={15} />} title="2 · Rule book" text="Real laws stored as rules, each with a value, a start date and a link to the source. Example: German minimum wage €13.90/h in 2026, €14.60/h from 2027." />
            <Down />
            <Box icon={<Cpu size={15} />} title="3 · Checker" text="Plain if-this-then-that logic compares the change with the rules that apply on its start date. It also recalculates the pay gap before and after. Same input, same answer, every time." strong />
            <Down />
            <Box icon={<Bot size={15} />} title="4 · Explainer" text="Turns each finding into a plain sentence and a suggested fix. It uses fixed sentences, not AI. It explains, it never decides." />
            <Down />
            <Box icon={<ShieldCheck size={15} />} title="5 · Screen" text="The person sees severity, the law, and the fix. They approve, justify, or send it back." />
          </div>
          <Card className="flex flex-col gap-1.5 border-brand bg-brand-soft/40 p-4 text-[14px] leading-[21px]">
            <b>Why rules and not AI for the decision?</b>
            <span className="text-ink-2">Pay and law must be exact and explainable. Every alert points to a rule anyone can check. There is no AI in this app.</span>
          </Card>
          <Card className="flex flex-col gap-1.5 p-4 text-[14px] leading-[21px]">
            <b>Why the start date matters</b>
            <span className="text-ink-2">
              A raise to €14.00/h entered today but starting 1 Jan 2027 looks fine under today's law (€13.90), but is illegal under next year's (€14.60). Upstream checks the law that will apply <i>on the start date</i>. A simple checker misses this.
            </span>
          </Card>
        </Section>

        {/* 7. Screens */}
        <Section n="6" title="The four screens">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ScreenCard id="check" icon={<ShieldCheck size={15} />} title="Pay changes" who="For the manager / HR" text="One raise, checked live. Findings, the pay-gap meter, justify, approve." onClick={() => open('PC-1042')} />
            <ScreenCard id="radar" icon={<CalendarClock size={15} />} title="Law changes" who="For the payroll lead" text="Upcoming law changes and the exact employees each one affects, with cost." onClick={() => go('radar')} />
            <ScreenCard id="readiness" icon={<Scale size={15} />} title="Pay gaps" who="For HR / rewards lead" text="Pay gap per country and job level, and how much of it is already explained." onClick={() => go('readiness')} />
            <ScreenCard id="rules" icon={<BookOpen size={15} />} title="Rule book" who="For anyone who asks 'why?'" text="Every rule, its value, start date, status and source link, in plain English." onClick={() => go('rules')} />
          </div>
        </Section>

        {/* 8. Real vs fake */}
        <Section n="7" title="What is real and what is made up">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Card className="flex flex-col gap-2 p-4">
              <b className="flex items-center gap-2 text-[14px]"><CheckCircle2 size={15} className="text-[#15803d]" /> Real</b>
              <ul className="list-disc pl-5 text-[14px] leading-[21px] text-ink-2">
                <li>The laws: EU pay-gap rules, minimum pay in 20 countries, the German minijob limit, India's 50% wage rule</li>
                <li>The pay-gap maths the law describes</li>
                <li>Country gap levels the fake data is tuned to</li>
              </ul>
            </Card>
            <Card className="flex flex-col gap-2 p-4">
              <b className="flex items-center gap-2 text-[14px]"><Database size={15} className="text-ink-3" /> Made up</b>
              <ul className="list-disc pl-5 text-[14px] leading-[21px] text-ink-2">
                <li>The company "Northwind Labs" and its 330 employees</li>
                <li>No real HR system connected, no server, no AI calls</li>
                <li>It's a working prototype, not legal advice</li>
              </ul>
            </Card>
          </div>
        </Section>

        {/* 9. Proof */}
        <Section n="8" title="What is tested, and what is not">
          <p>
            I hid mistakes in the made-up data and checked that the rules catch them all. That only shows the code does what I meant. It does not show that the rules are right for a real payroll.
          </p>
          <p className="text-[13px] text-ink-3">
            It already missed one: the first version flagged pay gaps in a 40-person office, but the rule starts at 100 people. My test had the same mistake, so it passed. Next step: a payroll person writes the test cases.
          </p>
        </Section>

        {/* 10. Glossary */}
        <Section n="9" title="Words used in the app">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-[14px] leading-[21px] sm:grid-cols-2">
            {GLOSSARY.map(([t, d]) => (
              <div key={t}>
                <dt className="font-semibold">{t}</dt>
                <dd className="text-ink-2">{d}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <div className="flex flex-wrap gap-2.5 border-t border-line pt-8">
          <button onClick={() => open('PC-1042')} className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-[14px] font-medium text-white hover:bg-[#004a44]">
            Open the app <ArrowRight size={15} />
          </button>
          <button onClick={() => go('todo')} className="rounded-lg border border-line bg-white px-4 py-2.5 text-[14px] font-medium hover:bg-subtle">
            Back to To do
          </button>
        </div>
      </div>
    </Shell>
  )
}

const GLOSSARY: [string, string][] = [
  ['Payroll', 'The monthly process of calculating and paying every employee.'],
  ['Cutoff', 'The last day changes can go into this month\'s payroll.'],
  ['Pay change', 'Any new number: a raise, a job offer, a new hire\'s salary.'],
  ['Input owner', 'The person who entered the change (manager, HR, recruiter).'],
  ['Category / level', 'A group of similar jobs, e.g. "level 4 in Germany". Gaps are measured inside it.'],
  ['Pay gap', 'How much less one gender earns per hour on average in a group, in %.'],
  ['Article 10 (5% trigger)', 'EU rule: an unexplained gap of 5% or more means a formal pay review.'],
  ['Justification', 'A fair, gender-neutral reason for a pay difference, saved as evidence.'],
  ['Effective date', 'The day a change or a law starts to apply.'],
  ['Rule pack', 'All rules for one country, each with value, dates and source.'],
  ['Minijob (DE)', 'A small German job with a monthly earnings limit (€603 in 2026).'],
  ['Shift left', 'Moving a check earlier in the process, where it\'s cheaper to fix.'],
]

const Eyebrow = ({ children }: { children: ReactNode }) => <span className="text-[12px] font-semibold tracking-[0.6px] text-ink-3 uppercase">{children}</span>

const Section = ({ n, title, children }: { n: string; title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-4">
    <h2 className="flex items-baseline gap-3 text-[22px] leading-[28px] font-semibold">
      <span className="font-mono text-[14px] text-brand">{n}</span>
      {title}
    </h2>
    <div className="flex flex-col gap-4 text-[15px] leading-[24px] text-ink-2">{children}</div>
  </section>
)

const Term = ({ children }: { children: ReactNode }) => <b className="text-ink">{children}</b>
const Mono = ({ children }: { children: ReactNode }) => <span className="font-mono text-[13px] font-semibold text-ink">{children}</span>

function Timeline() {
  const days: [string, string, boolean][] = [
    ['Day 3', 'Manager types a wrong raise', false],
    ['Days 4–24', 'Nobody notices', false],
    ['Day 26', 'Payroll team finds it, panics, fixes', true],
    ['Next month', 'Same mistake again', true],
  ]
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {days.map(([d, t, bad]) => (
        <div key={d} className={cn('rounded-lg border px-3 py-2.5', bad ? 'border-amber bg-amber-bg' : 'border-line bg-white')}>
          <div className="font-mono text-[12px] font-semibold text-ink-3">{d}</div>
          <div className={cn('text-[13px] leading-[18px]', bad ? 'text-amber-ink' : 'text-ink')}>{t}</div>
        </div>
      ))}
    </div>
  )
}

const Fact = ({ big, text }: { big: string; text: string }) => (
  <Card className="flex flex-col gap-1 p-4">
    <span className="display text-[28px] leading-[32px] text-brand">{big}</span>
    <span className="text-[13px] leading-[19px] text-ink-2">{text}</span>
  </Card>
)

const Compare = ({ title, items, bad }: { title: string; items: string[]; bad?: boolean }) => (
  <Card className={cn('flex flex-col gap-2 p-4', !bad && 'border-brand')}>
    <b className={cn('text-[14px]', bad ? 'text-ink-3' : 'text-brand')}>{title}</b>
    {items.map((i) => (
      <span key={i} className="flex items-start gap-2 text-[14px] leading-[20px]">
        {bad ? <XCircle size={15} className="mt-0.5 shrink-0 text-ink-3" /> : <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" />}
        {i}
      </span>
    ))}
  </Card>
)

const Step = ({ who, icon, children, last }: { who: string; icon: ReactNode; children: ReactNode; last?: boolean }) => (
  <div className="flex gap-3">
    <div className="flex flex-col items-center">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">{icon}</span>
      {!last && <span className="w-px flex-1 bg-line" />}
    </div>
    <div className="flex flex-col gap-0.5 pb-4 text-[14px] leading-[21px]">
      <span className="text-[12px] font-semibold tracking-[0.4px] text-ink-3 uppercase">{who}</span>
      <span className="text-ink">{children}</span>
    </div>
  </div>
)

const Box = ({ icon, title, text, strong }: { icon: ReactNode; title: string; text: string; strong?: boolean }) => (
  <div className={cn('flex gap-3 rounded-xl border bg-white p-4', strong ? 'border-brand' : 'border-line')}>
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">{icon}</span>
    <div className="flex flex-col gap-0.5">
      <b className="text-[14px] text-ink">{title}</b>
      <span className="text-[14px] leading-[20px]">{text}</span>
    </div>
  </div>
)

const Down = () => <ArrowDown size={16} className="mx-auto text-ink-3" />

const ScreenCard = ({ icon, title, who, text, onClick }: { id: Screen; icon: ReactNode; title: string; who: string; text: string; onClick: () => void }) => (
  <button onClick={onClick} className="group flex flex-col gap-1.5 rounded-xl border border-line bg-white p-4 text-left transition hover:border-brand">
    <span className="flex items-center justify-between">
      <b className="flex items-center gap-2 text-[15px] text-ink"><span className="text-brand">{icon}</span>{title}</b>
      <ArrowRight size={15} className="text-ink-3 group-hover:text-brand" />
    </span>
    <span className="text-[12px] font-medium text-brand">{who}</span>
    <span className="text-[14px] leading-[20px] text-ink-2">{text}</span>
  </button>
)
