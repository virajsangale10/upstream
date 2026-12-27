// Help. Figma: 13:2114.
import { useState, type ReactNode } from 'react'
import { CircleCheck, CircleHelp, Search } from 'lucide-react'
import { useStore } from '../state/store'
import { Card, EditNote, inputCls, Outline, PageHeader, Shell, Tabs, TextLink } from '../components/ui'

const WORDS: [string, string][] = [
  ['Pay gap', 'The percentage difference in average hourly pay between men and women in the same job group.'],
  ['Level', 'A group of jobs that need similar skill, effort and responsibility.'],
  ['Reason', 'A fair explanation for a pay difference that has nothing to do with gender. It is saved as evidence.'],
  ['Minijob', 'A part-time job in Germany with a monthly pay limit (€603 in 2026, €633 from January 2027) and lower social contributions.'],
  ['Start date', 'The day a pay change takes effect. Upstream checks the law in force on that exact day.'],
]
const ABOUT: [string, string][] = [
  ['Problem', 'Pay mistakes are found days before payday, fixed in a rush, and come back next month. In one survey (HiBob), 55% called repeat errors their biggest headache. The person who made the mistake never hears about it.'],
  ['Users', 'Mainly the payroll lead: a small team, many countries. Also the managers and HR partners who enter changes, and the pay lead who reports EU pay gaps from June 2027.'],
  ['Why now', 'Under the EU Pay Transparency Directive, a pay gap of 5% or more needs a fair reason, or a formal pay review can follow. Any raise can cause one, so it should be checked when it is decided.'],
  ['What I chose and why', 'Check the change, not the payday run. Use the law on the start date. Fixed rules decide, not AI, so every answer can be traced to a source. Alert only when a change makes a gap worse, so people keep reading the alerts.'],
]
const RESULTS = [
  ['32 of 32', 'planted mistakes caught'],
  ['0', 'false alarms'],
  ['30', 'caught by a simple checker'],
]

export default function Help({ tab }: { tab: 'how' | 'about' }) {
  const { go, open, reset, setTour } = useStore()
  const [q, setQ] = useState('')
  const words = WORDS.filter((w) => w.join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Shell>
      <PageHeader title="Help" />
      <Tabs
        value={tab}
        onChange={(v) => go(v === 'how' ? 'explain' : 'about')}
        options={[
          ['how', 'How it works'],
          ['about', 'About this project'],
        ]}
      />
      {tab === 'how' ? (
        <>
          <section className="flex flex-col gap-4">
            <h2 className="display text-[26px] leading-[30px]">Spell-check, but for pay changes.</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Step text="Tom enters a 1% raise">
                <span className="flex justify-between text-[13px] font-medium text-ink-2">
                  Jonas Hartmann <EditNote size={18} />
                </span>
                <b className="mt-1 block font-semibold">€28,912 → €29,201</b>
              </Step>
              <Step tone="border-amber/25 bg-amber-bg" text="Upstream checks the law on the start date, 1 Jan 2027">
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-amber">
                  <CircleHelp size={15} /> Must fix <span className="ml-auto">€14.04/h</span>
                </span>
                <span className="mt-1 text-[14px]">Fine today, below €14.60 in January</span>
              </Step>
              <Step tone="border-brand/20 bg-brand-soft" text="You pick a fix and approve. Upstream never changes pay by itself.">
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-brand">
                  <CircleCheck size={15} /> Approved <span className="ml-auto">€14.60/h</span>
                </span>
                <span className="mt-1 text-[14px]">Pay set to €30,368</span>
              </Step>
            </div>
            <div className="flex flex-wrap gap-6">
              <TextLink onClick={() => setTour(0)}>Show me around</TextLink>
              <TextLink onClick={() => open('PC-1042')}>Try Jonas's raise</TextLink>
              <TextLink onClick={() => go('guide')}>Read the 5-minute guide</TextLink>
            </div>
          </section>
          <section className="flex flex-col gap-4 sm:mt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[18px] leading-6 font-semibold">Words to know</h2>
              <label className="relative w-full sm:w-56">
                <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search words" aria-label="Search words" className={`${inputCls} pl-9`} />
              </label>
            </div>
            <Card className="divide-y divide-line">
              {words.map(([w, d]) => (
                <div key={w} className="grid grid-cols-1 gap-x-6 px-6 py-4 sm:grid-cols-[196px_1fr]">
                  <b className="font-semibold">{w}</b>
                  <span className="text-[14px] leading-5 text-ink-2">{d}</span>
                </div>
              ))}
              {!words.length && <p className="px-6 py-4 text-ink-2">No word found.</p>}
            </Card>
          </section>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {ABOUT.map(([t, d]) => (
              <Card key={t} className="p-6">
                <h2 className="mb-2 font-semibold">{t}</h2>
                <p className="text-ink-2">{d}</p>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {RESULTS.map(([v, l]) => (
              <Card key={l} className="p-6">
                <p className="display text-[32px] leading-[38px] text-brand">{v}</p>
                <p className="text-ink-2">{l}</p>
              </Card>
            ))}
          </div>
          <p className="text-[13px] text-ink-2">Test data is clean and made up, so real data will be harder. This is a portfolio prototype, not legal advice. There is no live AI, email or HR system behind it.</p>
        </>
      )}
      <div className="border-t border-line pt-5">
        <Outline onClick={() => window.confirm('Start the demo again? Your changes will be lost.') && reset()}>Reset the demo</Outline>
      </div>
    </Shell>
  )
}

const Step = ({ children, text, tone = 'border-line bg-canvas' }: { children: ReactNode; text: string; tone?: string }) => (
  <Card className="flex min-h-[212px] flex-col justify-between gap-4 p-6">
    <div className={`grid min-h-20 content-center rounded-lg border px-4 ${tone}`}>{children}</div>
    <p className="max-w-[200px] font-semibold">{text}</p>
  </Card>
)
