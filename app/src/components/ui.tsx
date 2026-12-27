// Shared parts, measured from the Figma section "UPSTREAM UI - V2".
import { useEffect, useState, type ReactNode } from 'react'
import { BookOpen, Calculator, Check, ChevronRight, CircleAlert, CircleCheck, CircleHelp, Clock, Landmark, ListTodo, Scale, X } from 'lucide-react'
import { cn, exact, fmtDate } from '../lib'
import { groupOf, useStore, type Group, type Screen } from '../state/store'

export const MonoChip = ({ children }: { children: ReactNode }) => <span className="font-mono text-[13px] leading-[18px] text-ink-2">{children}</span>

export const Card = ({ className, children, tour }: { className?: string; children: ReactNode; tour?: string }) => <div data-tour={tour} className={cn('rounded-xl border border-line bg-white', className)}>{children}</div>

type Btn = { onClick?: () => void; children: ReactNode; disabled?: boolean; className?: string; type?: 'button' | 'submit' }
export const Primary = ({ className, type = 'button', next, ...p }: Btn & { next?: boolean }) => (
  <button
    data-next={next || undefined}
    type={type}
    {...p}
    className={cn(
      'inline-flex items-center justify-center gap-2 rounded-xl border border-brand bg-brand px-6 py-2.5 text-[14px] leading-5 font-medium text-white hover:bg-[#004a44] disabled:cursor-not-allowed disabled:border-line disabled:bg-chip disabled:text-ink-2',
      className,
    )}
  />
)
export const Outline = ({ className, type = 'button', ...p }: Btn) => (
  <button type={type} {...p} className={cn('inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-[14px] leading-5 font-medium text-ink hover:border-brand', className)} />
)
export const TextLink = ({ className, type = 'button', ...p }: Btn) => (
  <button type={type} {...p} className={cn('inline-flex items-center gap-1.5 text-left text-[14px] leading-5 font-medium text-brand hover:underline', className)} />
)

export const Pill = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={cn('inline-flex items-center gap-1.5 rounded-full border px-[15px] py-[7px] text-[14px] leading-5 font-medium whitespace-nowrap', on ? 'border-brand/20 bg-brand-soft text-brand' : 'border-line bg-white text-ink-2 hover:border-brand/40')}
  >
    {children}
  </button>
)

export const TONE: Record<Group, { label: string; bg: string; text: string; Icon: typeof Check }> = {
  fix: { label: 'Must fix', bg: 'bg-stop-bg', text: 'text-stop', Icon: CircleAlert },
  decide: { label: 'Decide', bg: 'bg-amber-bg', text: 'text-amber', Icon: CircleHelp },
  ready: { label: 'Ready', bg: 'bg-brand-soft', text: 'text-brand', Icon: CircleCheck },
  waiting: { label: 'Waiting', bg: 'bg-chip', text: 'text-ink-2', Icon: Clock },
  done: { label: 'Done', bg: 'bg-brand-soft', text: 'text-brand', Icon: CircleCheck },
}
export function Status({ g, label }: { g: Group; label?: string }) {
  const t = TONE[g]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] leading-[18px] font-medium whitespace-nowrap', t.bg, t.text)}>
      <t.Icon size={15} /> {label ?? t.label}
    </span>
  )
}

/** A closed row with an arrow. The "Show details" switch opens every one. */
export function More({ title, children, open: forced = false }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  const { detailed } = useStore()
  const [open, setOpen] = useState(forced || detailed)
  useEffect(() => setOpen(forced || detailed), [forced, detailed])
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left font-semibold sm:px-6">
        <span className="min-w-0 flex-1">{title}</span>
        <ChevronRight size={18} className={cn('shrink-0 text-ink-2 transition-transform', open && 'rotate-90')} />
      </button>
      {open && <div className="border-t border-line/60 bg-canvas px-4 py-4 text-[14px] leading-5 sm:px-6">{children}</div>}
    </div>
  )
}
export const MoreGroup = ({ children }: { children: ReactNode }) => <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">{children}</div>

export const PageHeader = ({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="flex flex-col gap-1.5">
      <h1 className="display text-[32px] leading-[38px]">{title}</h1>
      {sub && <p className="text-ink-2">{sub}</p>}
    </div>
    {children}
  </div>
)

export const inputCls = 'w-full rounded-lg border border-line bg-white px-[13px] py-[9px] text-[15px] leading-[22px] text-ink placeholder:text-ink-2/60'

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex overflow-y-auto bg-ink/40 p-4 print:static print:bg-white" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cn('m-auto w-full rounded-xl border border-line bg-white p-5 sm:p-6', wide ? 'max-w-[760px]' : 'max-w-[560px]')} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="display text-[26px] leading-8">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 shrink-0 place-items-center rounded-full border border-line hover:border-brand print:hidden">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const NAV: [Screen, string, string, typeof Check][] = [
  ['welcome', 'Check pay', 'Check', Calculator],
  ['todo', 'To do', 'To do', ListTodo],
  ['radar', 'Law changes', 'Law changes', Landmark],
  ['readiness', 'Pay gaps', 'Pay gaps', Scale],
  ['rules', 'Rule book', 'Rules', BookOpen],
]

/** A date shown as "1 Jan 2027". Click or press Enter to open the calendar. */
export function DateField({ value, onChange, onBlur, min, label }: { value: string; onChange: (v: string) => void; onBlur?: () => void; min?: string; label: string }) {
  return (
    <span className={cn(inputCls, 'relative block focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand')}>
      {value ? fmtDate(value) : 'Pick a date'}
      <input
        type="date"
        aria-label={label}
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker()
          } catch {
            /* the browser opens its own picker */
          }
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </span>
  )
}

export function Tabs<T extends string>({ value, options, onChange, full }: { value: T; options: [T, string][]; onChange: (v: T) => void; full?: boolean }) {
  return (
    <div role="tablist" className={cn('rounded-xl border border-line bg-white p-1.5', full ? 'grid grid-cols-2' : 'inline-flex w-fit')}>
      {options.map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)} className={cn('rounded-lg px-4 py-2 font-semibold', value === id ? 'bg-brand-soft text-brand' : 'text-ink-2 hover:text-ink')}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** The two step icons in the design (Material "edit note" and "fact check"). */
export const EditNote = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className="text-brand" aria-hidden>
    <path d="M3 10h11v2H3v-2zm0-2h11V6H3v2zm0 8h7v-2H3v2zm15.01-3.13.71-.71a.996.996 0 0 1 1.41 0l.71.71c.39.39.39 1.02 0 1.41l-.71.71-2.12-2.12zm-.71.71-5.3 5.3V21h2.12l5.3-5.3-2.12-2.12z" />
  </svg>
)
export const FactCheck = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-brand" aria-hidden>
    <rect x="3" y="4" width="18" height="16" rx="1" />
    <path d="M6 8.5h4M6 12h4M6 15.5h4M13 12l1.8 1.8L18 10.5" />
  </svg>
)

/** Logo path exported from Figma (13:10). */
export const Brand = () => (
  <span className="flex items-center gap-2.5">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 2.5L4.5 5.6V11.4C4.5 16.35 7.7 20.9 12 22.25C16.3 20.9 19.5 16.35 19.5 11.4V5.6L12 2.5V2.5" fill="#005C55" />
      <path d="M9.5 12.2L11.2 13.9L14.8 10.1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="white" />
    </svg>
    <span className="text-[18px] leading-6 font-semibold tracking-[-0.45px]">Upstream</span>
  </span>
)

export const TwoBars = ({ a, b, cur, ok }: { a: number; b: number; cur: string; ok?: boolean }) => {
  const max = Math.max(a, b) * 1.16
  const row = (label: string, v: number, cls: string, text: string) => (
    <div className="grid grid-cols-[72px_1fr_auto] items-center gap-4 text-[14px]">
      <span className={text}>{label}</span>
      <span className="h-2.5 rounded-full bg-track"><span className={cn('block h-full rounded-full', cls)} style={{ width: `${(v / max) * 100}%` }} /></span>
      <b className={cn('text-right font-semibold', text)}>{exact(v, cur)}</b>
    </div>
  )
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-lg border border-line bg-white p-4">
      {row("This pay", a, ok ? "bg-brand" : "bg-stop", ok ? "text-brand" : "text-stop")}
      {row("Minimum", b, "bg-ink-2", "text-ink")}
    </div>
  )
}

export const FEEDBACK = 'https://virajsangale10.github.io/feedback/?p=upstream'

/** Page frame: top bar on desktop, bottom tabs on a phone. */
export function Shell({ children, narrow, bar }: { children: ReactNode; narrow?: boolean; bar?: ReactNode }) {
  const { screen, go, tickets, employees, detailed, setDetailed } = useStore()
  const on = (s: Screen) => screen === s || (s === 'todo' && (screen === 'check' || screen === 'new'))
  const need = tickets.filter((t) => ['fix', 'decide'].includes(groupOf(t, employees))).length
  const width = narrow ? 'max-w-[760px]' : 'max-w-[960px]'
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-white print:hidden">
        <div className="mx-auto flex h-14 max-w-[960px] items-center justify-between px-4 sm:h-16 sm:px-6">
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => go('welcome')} aria-label="Upstream, go to Check pay">
              <Brand />
            </button>
            <nav aria-label="Main" className="hidden items-center gap-5 md:flex">
              {NAV.map(([s, label]) => (
                <button
                  key={s}
                  type="button"
                  aria-current={on(s) ? 'page' : undefined}
                  onClick={() => go(s)}
                  className={cn('flex h-16 items-center gap-2 border-y-2 border-t-transparent text-[14px] leading-5 font-medium whitespace-nowrap', on(s) ? 'border-b-brand text-brand' : 'border-b-transparent text-ink-2 hover:text-ink')}
                >
                  {label}
                  {s === 'todo' && need > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brand-soft px-2 text-[13px] text-brand">{need}</span>}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2.5 text-[14px] leading-5 font-medium text-ink-2 sm:flex">
              Show details
              <button
                type="button"
                role="switch"
                aria-checked={detailed}
                aria-label="Show details"
                onClick={() => setDetailed(!detailed)}
                className={cn('flex h-6 w-11 items-center rounded-full border px-px', detailed ? 'justify-end border-brand bg-brand' : 'border-line bg-chip')}
              >
                <span className="size-5 rounded-full border border-line bg-white" />
              </button>
            </span>
            <button type="button" aria-label="Help" onClick={() => go('explain')} className={cn('grid size-9 place-items-center rounded-full border text-[14px] font-medium hover:border-brand', ['explain', 'about', 'guide'].includes(screen) ? 'border-brand/30 bg-brand-soft text-brand' : 'border-line bg-white text-ink-2')}>
              ?
            </button>
          </div>
        </div>
      </header>
      <main className={cn('mx-auto flex flex-col gap-6 px-4 pt-6 sm:px-6', width, narrow ? 'sm:pt-8' : 'sm:pt-10', bar ? 'pb-44 md:pb-28' : 'pb-28')}>{children}
        <footer className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4 text-[13px] leading-[18px] text-ink-2 print:hidden">
          <a href={FEEDBACK} target="_blank" rel="noreferrer" className="font-medium text-brand hover:underline">Work in payroll or HR? Tell me what is wrong or missing</a>
          <button type="button" onClick={() => go('about')} className="font-medium text-brand hover:underline">About this project</button>
          <span>A portfolio project by Viraj Sangale. Made-up people, published laws. Not legal advice.</span>
        </footer>
      </main>
      {bar && (
        <div data-tour="bar" className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-white md:bottom-0 print:hidden">
          <div className={cn('mx-auto flex min-h-16 items-center justify-between gap-4 px-4 py-2 sm:px-6', width)}>{bar}</div>
        </div>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-5 border-t border-line bg-white md:hidden print:hidden">
        {NAV.map(([s, , short, Icon]) => (
          <button key={s} type="button" aria-current={on(s) ? 'page' : undefined} onClick={() => go(s)} className={cn('flex flex-col items-center justify-center gap-1 text-[12px] leading-4 font-medium', on(s) ? 'text-brand' : 'text-ink-2')}>
            <Icon size={20} /> {s === 'todo' && need > 0 ? `${short} (${need})` : short}
          </button>
        ))}
      </nav>
    </div>
  )
}

export function Toast() {
  const { toast, undo, closeToast } = useStore()
  if (!toast) return null
  return (
    <div role="status" className="fixed bottom-36 left-1/2 z-[60] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-4 rounded-xl bg-ink px-4 py-3 text-[14px] leading-5 text-white md:bottom-20 print:hidden">
      <CircleCheck size={17} className="shrink-0" />
      <span>{toast.text}</span>
      {toast.undo && (
        <button type="button" onClick={undo} className="font-semibold text-[#9fe0d6] hover:underline">
          Undo
        </button>
      )}
      {!toast.undo && (
        <button type="button" aria-label="Close message" onClick={closeToast}>
          <X size={15} />
        </button>
      )}
    </div>
  )
}
