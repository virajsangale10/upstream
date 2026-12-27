// Pay gaps. Figma: 13:1428.
import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { LEVELS } from '../domain/types'
import { categoryKey, payGap } from '../engine/gap'
import { allReadiness, costToClose, type EntityReadiness } from '../engine/readiness'
import { GAP_TARGETS } from '../data/generate'
import { groupName } from '../narrator/narrator'
import { AS_OF } from '../rules/packs'
import { cn, countryName, fmtDate, levelName, money } from '../lib'
import { useStore } from '../state/store'
import { Card, Modal, More, MoreGroup, Outline, PageHeader, Primary, Shell, Status } from '../components/ui'
import ReasonForm from '../components/ReasonForm'

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const abs = (g: number | null) => (g === null ? 'n/a' : `${Math.abs(g).toFixed(1)}%`)
const ahead = (g: number | null) => (g !== null && g < 0 ? ' women ahead' : '')
const report = (e: EntityReadiness) => (e.band.firstReport ? `First report by ${fmtDate(e.band.firstReport)}` : 'No report needed')

export default function Readiness() {
  const { employees, justifications, addJustification, detailed } = useStore()
  const ents = useMemo(() => allReadiness(employees, justifications, AS_OF), [employees, justifications])
  const [writing, setWriting] = useState<string | null>(null)
  const [plan, setPlan] = useState<string | null>(null)
  const [showReport, setShowReport] = useState(false)
  const over = ents.reduce((s, e) => s + e.over, 0)
  const done = ents.reduce((s, e) => s + e.justified, 0)
  const todo = ents.flatMap((e) => e.cells.filter((c) => c.overThreshold && !c.justified))

  return (
    <Shell>
      <PageHeader
        title={todo.length ? `${todo.length} job group${todo.length === 1 ? ' still needs' : 's still need'} a reason` : 'Every gap has a reason'}
        sub={`${over} group${over === 1 ? ' has' : 's have'} a gap of 5% or more between men and women. ${done} already ${done === 1 ? 'has' : 'have'} a written reason.`}
      />

      {todo.length > 0 && (
        <section data-tour="gaps" className="flex flex-col gap-4 sm:mt-2">
          <h2 className="text-[18px] leading-6 font-semibold">Do these first</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {todo.map((c, i) => {
              const cat = employees.filter((e) => categoryKey(e) === c.key)
              const g = payGap(cat)
              const cost = costToClose(cat)
              // With fewer than 3 people on a side, an average could give away one person's pay.
              const hide = Math.min(g.nM, g.nF) < 3
              const Btn = i === 0 ? Primary : Outline
              return (
                <Card key={c.key} className="flex flex-col items-start gap-3 p-6">
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{cap(groupName(c.key))}</h3>
                    <Status g="decide" label="Needs a reason" />
                  </div>
                  <p className="display text-[32px] leading-[38px]">{abs(g.gapPct)}</p>
                  <p className="text-[14px] leading-5 text-ink-2">
                    {(g.gapPct ?? 0) > 0 ? 'Men' : 'Women'} earn more.{' '}
                    {hide ? 'Average pay is hidden because a group has fewer than 3 people.' : `${g.nM} men average ${money(g.meanM, 'EUR', 2)} an hour, ${g.nF} women average ${money(g.meanF, 'EUR', 2)}.`}
                  </p>
                  <div className="mt-auto flex flex-col items-start gap-2 pt-2">
                    <Btn onClick={() => setWriting(c.key)} className="px-4 py-2">
                      Write a reason
                    </Btn>
                    {cost && <Outline className="px-4" onClick={() => setPlan(plan === c.key ? null : c.key)}>Close the gap, about {money(cost.cost)} a year</Outline>}
                  </div>
                  {cost && (!hide || plan === c.key) && (
                    <p className="text-[13px] leading-[18px] text-ink-2">
                      Estimate: raises {cost.group === 'F' ? "women's" : "men's"} average pay until the gap is 4.9%.
                      {(plan === c.key || detailed) && !hide && ` Split evenly, that is about ${money(cost.cost / cost.people)} a year for each of ${cost.people} people. To do it, enter a raise for each of them in To do.`}
                    </p>
                  )}
                </Card>
              )
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-4 sm:mt-2">
        <h2 className="text-[18px] leading-6 font-semibold">All groups</h2>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[14px] leading-5">
            <thead className="bg-canvas text-left text-[13px] text-ink-2">
              <tr>
                <th className="px-6 py-3 font-medium">Level</th>
                {ents.map((e) => (
                  <th key={e.country} className="px-3 py-3 font-medium">
                    {countryName(e.country)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {LEVELS.map((l) => (
                <tr key={l} className="border-t border-line">
                  <td className="px-6 py-3 font-semibold">{cap(levelName(l))}</td>
                  {ents.map((e) => {
                    const c = e.cells.find((x) => x.level === l)!
                    return (
                      <td key={e.country} className="px-3 py-3">
                        <span className="flex min-h-[26px] flex-wrap items-center gap-2">
                          <span className={cn(c.overThreshold && 'font-semibold')}>
                            {abs(c.gapPct)}
                            <span className="font-normal text-ink-2">{ahead(c.gapPct)}</span>
                          </span>
                          {c.overThreshold && <Status g={c.justified ? 'ready' : 'decide'} label={c.justified ? 'Has a reason' : 'Needs a reason'} />}
                          {detailed && <span className="text-[13px] text-ink-2">{c.n} people</span>}
                        </span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="-mt-1 text-[13px] text-ink-2">Men earn more unless it says 'women ahead'.</p>
      </section>

      <section className="flex flex-col items-start gap-4 sm:mt-2">
        <h2 className="text-[18px] leading-6 font-semibold">When do we report?</h2>
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          {ents.map((e) => (
            <Card key={e.country} className="p-4">
              <p className="font-semibold">
                {countryName(e.country)}, {e.headcount} people
              </p>
              <p className="mt-1 text-[14px] leading-5 text-ink-2">{report(e)}</p>
            </Card>
          ))}
        </div>
        <Outline onClick={() => setShowReport(true)}>Preview report</Outline>
      </section>

      <MoreGroup>
        <More title="How is a pay gap worked out?">
          <div className="flex flex-col gap-2 text-ink-2">
            <p>Gap = (men's average hourly pay − women's average hourly pay) ÷ men's average. We compare people in the same country and level. People whose gender is not recorded are left out of the average.</p>
            <p>The EU rule covers employers with 100 or more people. At 5% or more, the company needs a fair reason. Without one, and if it is not fixed within 6 months, EU law asks for a formal pay review (Directive 2023/970, Art. 10).</p>
            <p>
              The demo data is made up. It is tuned to be close to approximate country figures that I still need to confirm with Eurostat (Germany {GAP_TARGETS.DE}%, France {GAP_TARGETS.FR}%, Netherlands {GAP_TARGETS.NL}%).
            </p>
          </div>
        </More>
        {detailed && <More title={`Saved reasons (${justifications.length})`}>
          <ul className="flex flex-col gap-3">
            {justifications.map((j, i) => (
              <li key={i}>
                <b className="font-semibold">{cap(groupName(j.categoryKey))}.</b> {j.note} <span className="text-ink-2">Saved by {j.by}, {fmtDate(j.date)}</span>
              </li>
            ))}
          </ul>
        </More>}
      </MoreGroup>

      {writing && (
        <Modal title={cap(groupName(writing))} onClose={() => setWriting(null)} wide>
          <ReasonForm
            who={groupName(writing)}
            question="Why is this gap fair?"
            note="Only write what you can prove. Workers may ask to see how pay is decided."
            onSave={(reason, note) => {
              addJustification({ categoryKey: writing, reason, note, date: AS_OF, by: 'You' })
              setWriting(null)
            }}
          />
        </Modal>
      )}
      {showReport && (
        <Modal title="Pay-gap report preview" onClose={() => setShowReport(false)} wide>
          <p className="text-[14px] leading-5 text-ink-2">Northwind Labs, {fmtDate(AS_OF)}. Directive (EU) 2023/970, Art. 9. Made-up data, not a real filing.</p>
          {ents.map((e) => (
            <section key={e.country} className="mt-5 border-t border-line pt-4">
              <h3 className="mb-2 font-semibold">
                {countryName(e.country)}, {e.headcount} people. {report(e)}
              </h3>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-1 text-[14px] leading-5 sm:grid-cols-2">
                {(
                  [
                    ['Average gap', abs(e.overallGap) + ahead(e.overallGap)],
                    ['Median gap', abs(e.medianGap) + ahead(e.medianGap)],
                    ['Bonus gap', 'No bonus data in the demo'],
                    ['Gender recorded', `${e.coveragePct.toFixed(0)}%`],
                    ['Women, lowest to highest paid quarter', e.quartiles.map((x) => `${x.femalePct.toFixed(0)}%`).join(', ')],
                    ['Groups at 5% or more', e.cells.filter((c) => c.overThreshold).map((c) => `${levelName(c.level)} ${abs(c.gapPct)}${c.justified ? ' (has a reason)' : ''}`).join(', ') || 'None'],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-ink-2">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
          <div className="mt-6 flex justify-end print:hidden">
            <Outline onClick={() => window.print()}>
              <Printer size={16} /> Print
            </Outline>
          </div>
        </Modal>
      )}
    </Shell>
  )
}
