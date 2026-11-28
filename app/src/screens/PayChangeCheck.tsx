// Pay Change Check: matches Figma frame "PC-1042 · Raise for Lena Fischer" (UPSTREAM UI).
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUp, ChevronDown, CircleCheck, ExternalLink, FileText, Info, OctagonX, RefreshCw, Search, ShieldCheck, Sparkles, TriangleAlert, User } from 'lucide-react'
import type { Finding, Justification } from '../domain/types'
import { checkPayChange, checkPayGap, isError, maxPayUnderThreshold } from '../engine/checks'
import { narrator, type Segment } from '../narrator/narrator'
import { AS_OF } from '../rules/packs'
import { cn, fmtDate, money } from '../lib'
import { useStore, type ActivityItem, type Ticket } from '../state/store'
import { MonoChip } from '../components/ui'

const REASONS: { id: Justification['reason']; label: string }[] = [
  { id: 'performance', label: 'Performance rating' },
  { id: 'market', label: 'Market data' },
  { id: 'scope', label: 'Scope of role' },
  { id: 'tenure', label: 'Tenure' },
]


const firstName = (owner: string) => owner.replace(/\s*\(.*\)$/, '').split(' ')[0]
const fullName = (owner: string) => owner.replace(/\s*\(.*\)$/, '')

export default function PayChangeCheck() {
  const { tickets, currentId, employees, updateTicket, approve, sendBack } = useStore()
  const t = tickets.find((x) => x.id === currentId) ?? tickets[0]
  const { change } = t
  const e = change.employee

  // Evaluate against the population as it was before this change (so approved tickets keep their history).
  const population = useMemo(() => employees.map((x) => (x.id === e.id ? { ...x, annualPay: e.annualPay } : x)), [employees, e])
  const findings = useMemo(() => checkPayChange(change, population), [change, population])
  const gap = findings.find((f) => f.ruleId === 'EU_PTD_ART10')
  const needsJust = !!gap?.needsJustification
  const blocked = findings.some((f) => f.severity === 'block')
  const cap = useMemo(() => maxPayUnderThreshold(change, population), [change, population])
  const capGap = cap !== null ? (checkPayGap({ ...change, newAnnualPay: cap }, population)[0]?.facts.after as number) : null
  const ctx = { change, findings, cap, capGap }
  const open = findings.filter(isError)
  const done = t.status !== 'open'

  const approveLabel = needsJust ? 'Approve with justification' : 'Approve'
  const approveDisabled = done || blocked || (needsJust && !t.justification)
  const approveWhy = blocked ? 'Resolve blocking findings first' : needsJust && !t.justification ? 'Add a justification in the assistant panel first' : undefined

  return (
    <div className="min-h-screen bg-canvas">
      {/* Contextual top bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-white px-4 lg:px-16">
        <div className="mx-auto flex h-14 max-w-[1152px] items-center justify-between px-2 lg:px-6">
          <TicketMenu current={t} />
          <div className="flex items-center gap-2.5">
            <button
              disabled={done || open.length === 0}
              onClick={() => sendBack(t, narrator.sendBackMessage(findings, e, change.enteredBy))}
              className="rounded-lg border border-line bg-white px-[15px] py-[7px] text-[13px] leading-[18px] font-medium text-ink hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send back to {firstName(change.enteredBy)}
            </button>
            <button
              disabled={approveDisabled}
              title={approveWhy}
              onClick={() => approve(t)}
              className="rounded-lg bg-brand px-3.5 py-1.5 text-[13px] leading-[18px] font-medium text-white hover:bg-[#004a44] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {approveLabel}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 pt-8 pb-24 lg:px-[88px]">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Ticket column */}
          <div className="flex flex-col gap-6 lg:col-span-8">
            <section className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <h1 className="display text-[28px] leading-[34px]">
                  {t.id} · Raise for <span className="italic">{e.name}</span>
                </h1>
                <p className="text-[13px] leading-[19px] text-ink-2">
                  {e.role} · {money(e.annualPay, e.currency)} → <SalaryInput t={t} onChange={(n) => updateTicket(t.id, { change: { ...change, newAnnualPay: n }, justification: null })} /> / year (
                  {change.newAnnualPay >= e.annualPay ? '+' : ''}
                  {((change.newAnnualPay / e.annualPay - 1) * 100).toFixed(1)}%) · Effective {fmtDate(change.effectiveDate)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip t={t} needsJust={needsJust} blocked={blocked} />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-[11px] py-[5px] text-[13px] leading-[18px] font-medium text-ink-2">
                  <User size={13} strokeWidth={2} /> {fullName(change.enteredBy)}
                </span>
                <MonoChip>
                  {e.country} · {e.level}
                </MonoChip>
              </div>
            </section>

            <ChecksList findings={findings} t={t} />
            <GapCard finding={gap} />
            <Activity t={t} findings={findings} />
          </div>

          {/* Assistant */}
          <aside className="lg:sticky lg:top-[88px] lg:col-span-4 lg:self-start">
            <AssistantPanel t={t} ctx={ctx} needsJust={needsJust} />
          </aside>
        </div>
      </main>
    </div>
  )
}

  function Activity({ t, findings }: { t: Ticket; findings: Finding[] }) {
    const e = t.change.employee
    const passed = findings.filter((f) => f.severity === 'pass').length
    const openF = findings.filter(isError)
    const checksItem: ActivityItem = {
      kind: 'checks',
      who: `Upstream ran ${findings.length} checks`,
      text: `${passed} passed, ${openF.length} open${openF.length ? ` (${openF.map((f) => narrator.explain(f, e).short).join(', ')})` : ''}`,
      at: t.activity[0]?.at ?? '',
    }
    const items = [t.activity[0], checksItem, ...t.activity.slice(1)].filter(Boolean)
    return (
      <section className="flex flex-col gap-3 pt-1">
        <h2 className="display text-[28px] leading-[34px]">Activity</h2>
        <ol className="flex flex-col gap-4">
          {items.map((a, i) => (
            <ActivityRow key={i} a={a} />
          ))}
        </ol>
      </section>
    )
  }

  function ActivityRow({ a }: { a: ActivityItem }) {
    if (a.kind === 'comment' || a.kind === 'assistant') {
      const initials = a.kind === 'assistant' ? null : a.who.split(' ').map((p) => p[0]).join('').slice(0, 2)
      return (
        <li className="flex items-start gap-3">
          <div className="pt-0.5">
            <div className={cn('grid size-7 place-items-center rounded-full text-[12px] font-medium', initials ? 'bg-track text-ink' : 'bg-brand text-white')}>
              {initials ?? <Sparkles size={13} />}
            </div>
          </div>
          <div className="min-w-0 flex-1 rounded-xl border border-line bg-white p-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] leading-[18px] font-semibold">{a.who}</span>
              <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">{a.at}</span>
            </div>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-2">
              {a.kind === 'comment' && <span className="font-medium text-brand">@Upstream </span>}
              {a.text}
            </p>
          </div>
        </li>
      )
    }
    const icon =
      a.kind === 'entered' ? (
        <div className="grid size-7 place-items-center rounded-full bg-chip text-ink-2">
          <RefreshCw size={13} />
        </div>
      ) : a.kind === 'checks' ? (
        <div className="grid size-7 place-items-center rounded-full bg-brand-soft text-brand">
          <ShieldCheck size={13} />
        </div>
      ) : (
        <div className="grid size-7 place-items-center rounded-full bg-brand-soft text-brand">
          <CircleCheck size={13} />
        </div>
      )
    return (
      <li className="flex items-start gap-3">
        <div className="pt-0.5">{icon}</div>
        <div className="flex flex-col gap-0.5">
          <p className="text-[13px] leading-[18px] font-medium">
            {a.who} <span className="font-normal text-ink-2">· {a.text}</span>
          </p>
          <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">{a.at}</span>
        </div>
      </li>
    )
  }

  function AssistantPanel({ t, ctx, needsJust }: { t: Ticket; ctx: Parameters<typeof narrator.assistantSummary>[0]; needsJust: boolean }) {
    const { addActivity } = useStore()
    const s = narrator.assistantSummary(ctx)
    const [q, setQ] = useState('')
    const ask = (ev: FormEvent) => {
      ev.preventDefault()
      if (!q.trim()) return
      addActivity(t.id, { kind: 'comment', who: 'You', text: q.trim(), at: 'Just now' })
      addActivity(t.id, { kind: 'assistant', who: 'Upstream', text: narrator.answer(q, ctx), at: 'Just now' })
      setQ('')
    }
    return (
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-[17px] shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)]">
        <div className="flex items-center justify-between border-b border-line pb-[9px]">
          <div className="flex items-center gap-2">
            <div className="grid size-6 place-items-center rounded-full bg-brand text-white">
              <Sparkles size={13} />
            </div>
            <h2 className="display text-[28px] leading-[34px] whitespace-nowrap">Upstream Assistant</h2>
          </div>
          <MonoChip>{t.id}</MonoChip>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <p className="text-[13px] leading-[21px] text-ink">
              {s.lead.map((seg: Segment, i: number) =>
                seg.em ? (
                  <span key={i} className={cn('display text-[22px] leading-[28px]', seg.accent && 'text-brand')}>
                    {seg.t}
                  </span>
                ) : (
                  <span key={i}>{seg.t}</span>
                ),
              )}
            </p>
            <p className="text-[13px] leading-[18px] text-ink-2">{s.note}</p>
          </div>
          {t.status === 'sent_back' && t.sentBackMessage ? (
            <div className="rounded-xl border border-line bg-subtle p-[15px]">
              <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
                <FileText size={13} /> Sent to {fullName(t.change.enteredBy)}
              </div>
              <pre className="font-sans text-[12px] leading-[18px] whitespace-pre-wrap text-ink-2">{t.sentBackMessage}</pre>
            </div>
          ) : (
            needsJust && <JustificationCard t={t} />
          )}
        </div>

        <form onSubmit={ask} className="flex items-center gap-2 border-t border-line pt-[9px]">
          <input
            value={q}
            onChange={(ev) => setQ(ev.target.value)}
            placeholder="Ask Upstream or reply…"
            className="min-w-0 flex-1 rounded-lg border border-line bg-subtle px-[13px] py-[10px] text-[13px] text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none"
          />
          <button aria-label="Send reply" className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand text-white hover:bg-[#004a44]">
            <ArrowUp size={14} />
          </button>
        </form>
      </div>
    )
  }

  function JustificationCard({ t }: { t: Ticket }) {
    const { updateTicket } = useStore()
    const e = t.change.employee
    const [editing, setEditing] = useState(false)
    const [reason, setReason] = useState<Justification['reason']>(t.justification?.reason ?? 'performance')
    const [note, setNote] = useState(t.justification?.note ?? narrator.draftJustification(e, reason))
    const stored = !!t.justification
    const save = () => {
      updateTicket(t.id, { justification: { categoryKey: `${e.country}:${e.level}`, reason, note: note.trim(), date: AS_OF, by: 'You (Payroll)' } })
      setEditing(false)
    }
    return (
      <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-subtle p-[15px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold">
            <FileText size={13} className="text-brand" /> {stored ? 'Justification stored' : 'Draft justification'}
          </div>
          <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">Art. 10</span>
        </div>
        {editing ? (
          <>
            <label className="text-[12px] font-medium text-ink-2">
              Objective, gender-neutral reason
              <select
                value={reason}
                onChange={(ev) => {
                  const r = ev.target.value as Justification['reason']
                  setReason(r)
                  setNote(narrator.draftJustification(e, r))
                }}
                className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[13px] text-ink focus:border-brand focus:outline-none"
              >
                {REASONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <textarea
              value={note}
              onChange={(ev) => setNote(ev.target.value)}
              rows={4}
              className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[13px] leading-[18px] text-ink focus:border-brand focus:outline-none"
            />
            <p className="text-[12px] leading-4 text-ink-2">Stored as audit evidence for Art. 7 information requests.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(false)} className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-chip">
                Cancel
              </button>
              <button disabled={note.trim().length < 20} onClick={save} className="rounded-lg bg-brand px-3 py-1.5 text-[13px] font-medium text-white disabled:opacity-50">
                Use justification
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[13px] leading-[18px] text-ink-2">{note}</p>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">{stored ? `${REASONS.find((r) => r.id === reason)?.label} · audit evidence` : 'Audit-ready draft'}</span>
              {t.status === 'open' && (
                <button onClick={() => setEditing(true)} className="rounded-lg bg-brand px-3 py-1.5 text-[13px] leading-[18px] font-medium text-white hover:bg-[#004a44]">
                  {stored ? 'Edit' : 'Preview'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    )
  }

function SalaryInput({ t, onChange }: { t: Ticket; onChange: (n: number) => void }) {
  const fmt = (n: number) => money(n, t.change.employee.currency)
  const [v, setV] = useState(fmt(t.change.newAnnualPay))
  useEffect(() => setV(fmt(t.change.newAnnualPay)), [t.id, t.change.newAnnualPay]) // eslint-disable-line react-hooks/exhaustive-deps
  const commit = () => {
    const n = Number(v.replace(/[^\d.]/g, ''))
    if (n > 0 && n !== t.change.newAnnualPay) onChange(Math.round(n))
    else setV(fmt(t.change.newAnnualPay))
  }
  return (
    <input
      aria-label="New annual pay"
      value={v}
      disabled={t.status !== 'open'}
      onChange={(ev) => setV(ev.target.value)}
      onBlur={commit}
      onKeyDown={(ev) => ev.key === 'Enter' && (ev.target as HTMLInputElement).blur()}
      style={{ width: `${Math.max(v.length, 4) + 1}ch` }}
      className="border-b border-dashed border-ink-3 bg-transparent px-0.5 text-[13px] text-ink focus:border-brand focus:outline-none"
    />
  )
}

function StatusChip({ t, needsJust, blocked }: { t: Ticket; needsJust: boolean; blocked: boolean }) {
  const s =
    t.status === 'approved'
      ? { label: 'Approved', bg: 'bg-brand-soft', dot: 'bg-brand', ink: 'text-brand' }
      : t.status === 'sent_back'
        ? { label: `Sent back to ${firstName(t.change.enteredBy)}`, bg: 'bg-chip', dot: 'bg-ink-3', ink: 'text-ink-2' }
        : blocked
          ? { label: 'Blocked', bg: 'bg-red-50', dot: 'bg-red-600', ink: 'text-red-800' }
          : needsJust && !t.justification
            ? { label: 'Needs justification', bg: 'bg-amber-bg', dot: 'bg-amber', ink: 'text-amber-ink' }
            : { label: needsJust ? 'Justified · ready to approve' : 'Ready to approve', bg: 'bg-brand-soft', dot: 'bg-brand', ink: 'text-brand' }
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] leading-[18px] font-medium', s.bg, s.ink)}>
      <span className={cn('size-2 rounded-full', s.dot)} /> {s.label}
    </span>
  )
}

function ChecksList({ findings, t }: { findings: Finding[]; t: Ticket }) {
  const [all, setAll] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const e = t.change.employee
  const open = findings.filter(isError).length
  const shown = all ? findings : findings.filter((f) => f.severity !== 'info')
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="display text-[28px] leading-[34px]">
          Checks · {findings.length} run · {open} open
        </h2>
        {shown.length < findings.length || all ? (
          <button onClick={() => setAll(!all)} className="text-[13px] leading-[18px] font-medium text-ink-2 hover:text-ink">
            {all ? 'Show fewer' : `Show all ${findings.length}`}
          </button>
        ) : null}
      </div>
      <ul className="overflow-hidden rounded-xl border border-line bg-white">
        {shown.map((f, i) => {
          const n = narrator.explain(f, e)
          const key = `${f.ruleId}-${i}`
          const isOpen = expanded === key
          return (
            <li key={key} className={cn(i > 0 && 'border-t border-line', f.severity === 'warning' && 'bg-amber-bg/45', f.severity === 'block' && 'bg-red-50')}>
              <button onClick={() => setExpanded(isOpen ? null : key)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                <span className="flex items-center gap-3">
                  <SevIcon s={f.severity} />
                  <span className={cn('text-[13px]', isError(f) ? 'leading-[18px] font-semibold text-ink' : 'leading-[19px] text-ink-2')}>{n.title}</span>
                </span>
                <span className="flex items-center gap-2">
                  <MonoChip>{n.short}</MonoChip>
                  <ChevronDown size={14} className={cn('text-ink-3 transition-transform', isOpen && 'rotate-180')} />
                </span>
              </button>
              {isOpen && (
                <div className="flex flex-col gap-1.5 px-4 pb-3 pl-[50px] text-[13px] leading-[19px] text-ink-2">
                  <p>{n.explanation}</p>
                  {n.fix && (
                    <p>
                      <span className="font-medium text-ink">Fix: </span>
                      {n.fix}
                    </p>
                  )}
                  <p className="flex flex-wrap items-center gap-2 text-[12px]">
                    <MonoChip>{n.citation}</MonoChip>
                    {n.sourceUrl && (
                      <a href={n.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                        Source <ExternalLink size={11} />
                      </a>
                    )}
                  </p>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function SevIcon({ s }: { s: Finding['severity'] }) {
  if (s === 'warning') return <TriangleAlert size={20} className="shrink-0 text-amber-text" />
  if (s === 'block') return <OctagonX size={20} className="shrink-0 text-red-700" />
  if (s === 'info') return <Info size={20} className="shrink-0 text-ink-3" />
  return <CircleCheck size={20} strokeWidth={1.75} className="shrink-0 text-ink-2" />
}

function GapCard({ finding }: { finding?: Finding }) {
  if (!finding || finding.facts.insufficientData) {
    return (
      <div className="rounded-xl border border-line bg-white p-[17px]">
        <h3 className="display text-[28px] leading-[34px]">Gap · not applicable</h3>
        <p className="mt-1 text-[13px] text-ink-2">{finding ? 'Not enough men and women in this category to compute a gap.' : 'Art. 10 applies to EU entities only (DE, ES, NL).'}</p>
      </div>
    )
  }
  const [c, l] = String(finding.facts.category).split(':')
  const before = Math.abs(Number(finding.facts.before ?? 0))
  const after = Math.abs(Number(finding.facts.after))
  const thr = Number(finding.facts.threshold)
  const scale = Math.max(10, Math.ceil(Math.max(before, after) + 2))
  const pos = (v: number) => `${Math.min(100, (v / scale) * 100)}%`
  const widening = after > before
  const country = { DE: 'Germany', ES: 'Spain', NL: 'Netherlands' }[c] ?? c
  const womenAhead = Number(finding.facts.after) < 0
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-[17px]">
      <div className="flex items-center justify-between">
        <h3 className="display text-[28px] leading-[34px]">
          Gap · {l} {country}
        </h3>
        <span className="display text-[22px] leading-[28px]">
          {before.toFixed(1)}% → {after.toFixed(1)}%
        </span>
      </div>
      <div className="pt-1 pb-6">
        <div className="relative h-[3px] w-full rounded-full bg-track">
          <div className="absolute inset-y-0 left-0 rounded-l-full bg-ink-3" style={{ width: pos(Math.min(before, after)) }} />
          <div
            className={cn('absolute inset-y-0 rounded-r-full', widening ? 'bg-amber' : 'bg-brand')}
            style={{ left: pos(Math.min(before, after)), width: `calc(${pos(Math.max(before, after))} - ${pos(Math.min(before, after))})` }}
          />
          <div className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-ink-2" style={{ left: pos(before) }} />
          <div className={cn('absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white', widening ? 'bg-amber' : 'bg-brand')} style={{ left: pos(after) }} />
          <div className="absolute -top-2 h-6 border-l border-dashed border-ink-2" style={{ left: pos(thr) }} />
        </div>
        <div className="relative mt-2.5 h-4 font-mono text-[12px] leading-4 font-medium tracking-[0.1px]">
          <span className="absolute -translate-x-1/2 text-ink-2" style={{ left: pos(before) }}>
            {before.toFixed(1)}%
          </span>
          <span className={cn('absolute -translate-x-1/2', widening ? 'text-amber-text' : 'text-brand')} style={{ left: pos(after) }}>
            {after.toFixed(1)}%
          </span>
          <span className="absolute top-3.5 -translate-x-1/2 font-sans whitespace-nowrap text-ink-2" style={{ left: pos(thr) }}>
            {thr}% · Art.10 trigger
          </span>
        </div>
      </div>
      {womenAhead && <p className="-mt-2 text-[12px] text-ink-3">Women in this category are paid more on average. Art. 10 applies to a gap in either direction.</p>}
    </div>
  )
}

function TicketMenu({ current }: { current: Ticket }) {
  const { tickets, open, employees, newTicket, go } = useStore()
  const [isOpen, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (ev: MouseEvent) => ref.current && !ref.current.contains(ev.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  const matches = q.trim().length > 1 ? employees.filter((e) => `${e.name} ${e.role} ${e.country} ${e.level}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []
  const dot = (t: Ticket) => (t.status === 'approved' ? 'bg-brand' : t.status === 'sent_back' ? 'bg-ink-3' : 'bg-amber')
  return (
    <div ref={ref} className="relative flex items-center gap-3">
      <button onClick={() => setOpen(!isOpen)} className="flex items-center gap-1.5 text-[13px] leading-[18px] font-medium text-ink-2 hover:text-ink">
        <ArrowLeft size={20} strokeWidth={1.75} /> Pay changes
      </button>
      <span className="text-ink-3/60">/</span>
      <button onClick={() => setOpen(!isOpen)}>
        <MonoChip>{current.id}</MonoChip>
      </button>
      {isOpen && (
        <div className="absolute top-10 left-0 z-30 w-[360px] rounded-xl border border-line bg-white p-2 shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)]">
          <p className="px-2 pt-1 pb-1.5 text-[12px] font-medium text-ink-3">Pay changes</p>
          {tickets.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                open(t.id)
                setOpen(false)
              }}
              className={cn('flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-subtle', t.id === current.id && 'bg-subtle')}
            >
              <span className="flex items-center gap-2">
                <span className={cn('size-2 rounded-full', dot(t))} />
                {t.change.employee.name}
                <span className="text-ink-3">
                  {t.change.employee.country} · {t.change.employee.level}
                </span>
              </span>
              <span className="font-mono text-[11px] text-ink-3">{t.id}</span>
            </button>
          ))}
          <div className="mt-2 border-t border-line pt-2">
            <p className="px-2 pb-1.5 text-[12px] font-medium text-ink-3">New pay change</p>
            <label className="flex items-center gap-2 rounded-lg border border-line bg-subtle px-2.5 py-1.5">
              <Search size={13} className="text-ink-3" />
              <input value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Search employee, role, DE L3…" className="w-full bg-transparent text-[13px] focus:outline-none" />
            </label>
            {matches.map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  newTicket(e, Math.round((e.annualPay * 1.05) / 100) * 100)
                  setQ('')
                  setOpen(false)
                }}
                className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-subtle"
              >
                <span>
                  {e.name} <span className="text-ink-3">· {e.role}</span>
                </span>
                <span className="font-mono text-[11px] text-ink-3">
                  {e.country} · {e.level}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-1 border-t border-line pt-2 text-[12px]">
            {(
              [
                ['radar', 'Rule-Change Radar'],
                ['readiness', 'Pay-Gap Readiness'],
                ['rules', 'Rule Packs'],
              ] as const
            ).map(([s, label]) => (
              <button key={s} onClick={() => go(s)} className="rounded-md px-2 py-1 font-medium text-ink-2 hover:bg-subtle">
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
