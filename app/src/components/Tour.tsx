// Guided tour: dims the page, lights up one part at a time, and walks across the screens. It never changes any data.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../lib'
import { groupOf, useStore, type Screen, type Ticket } from '../state/store'
import type { Employee } from '../domain/types'
import { Outline, Primary } from './ui'

type Side = 'top' | 'bottom' | 'left' | 'right'
interface Step {
  screen: Screen
  target: string // data-tour name
  title: string
  text: string
  side: Side
}

const STEPS: Step[] = [
  { screen: 'todo', target: 'list', title: 'Only what needs you', text: 'Every pay change is checked by itself. The most urgent ones are on top, with one sentence on what is wrong.', side: 'bottom' },
  { screen: 'check', target: 'change', title: 'The pay change', text: 'What the person earns now, the new pay, and the start date. Change a number and the checks run again.', side: 'bottom' },
  { screen: 'check', target: 'problem', title: 'What is wrong, in plain words', text: 'Upstream checks the law on the day the change starts, and shows the problem before it reaches payroll.', side: 'bottom' },
  { screen: 'check', target: 'options', title: 'You pick the fix', text: 'Use a one-click fix, go ahead with a reason if the rules allow it, or send it back. Each fix is checked again before you see it.', side: 'top' },
  { screen: 'check', target: 'details', title: 'Details when you want them', text: 'The law, the maths and the history are here. They stay closed until you need them.', side: 'top' },
  { screen: 'check', target: 'bar', title: 'You stay in charge', text: 'Approve stays off until the problem is settled, and the bar tells you what is missing. Upstream never changes pay by itself.', side: 'top' },
  { screen: 'radar', target: 'law', title: 'See law changes coming', text: 'Who each new law affects and what it costs. One click creates all the raises.', side: 'bottom' },
  { screen: 'readiness', target: 'gaps', title: 'Pay gaps that need a reason', text: 'Job groups where men and women are paid 5% or more apart. Write a reason, or see the cost to close the gap.', side: 'bottom' },
  { screen: 'rules', target: 'rules', title: 'Every rule has a source', text: 'Minimum pay in 20 countries, with dates and a link you can open. You can also add a law from your own PDF or Word file.', side: 'bottom' },
  { screen: 'todo', target: 'new', title: 'Your turn', text: 'Open a pay change from the list, or check one of your own here. You can undo your last decision. To see this tour again, press "Show me around".', side: 'bottom' },
]

/** The pay change to show: Jonas's minimum-wage case if it is still open, otherwise any other that needs a decision. */
function example(tickets: Ticket[], employees: Employee[]): Ticket {
  const is = (g: string) => (t: Ticket) => groupOf(t, employees) === g
  const decide = tickets.filter(is('decide'))
  return tickets.filter(is('fix')).find((t) => t.id === 'PC-1042') ?? decide[0] ?? tickets.find(is('fix')) ?? tickets.find(is('ready')) ?? tickets[0]
}

const W = 340
const GAP = 16

export default function Tour() {
  const { tour, setTour, screen, currentId, tickets, employees, go, open } = useStore()
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [tip, setTip] = useState({ x: 12, y: 12 })
  const card = useRef<HTMLDivElement>(null)
  const dir = useRef(1)
  const ticket = useRef('')
  const step = tour === null ? null : STEPS[tour]

  const end = () => setTour(null)
  const move = (by: number) => {
    if (tour === null) return
    dir.current = by
    const n = tour + by
    if (n >= STEPS.length) end()
    else if (n >= 0) setTour(n)
  }

  // Find the part to light up. If it isn't on the page (already settled, for example), skip to the next one.
  useEffect(() => {
    if (tour === null || !step) {
      ticket.current = ''
      setRect(null)
      return
    }
    if (step.screen === 'check') {
      if (!ticket.current) ticket.current = example(tickets, employees).id
      if (screen !== 'check' || currentId !== ticket.current) return open(ticket.current)
    } else if (screen !== step.screen) return go(step.screen)

    setRect(null)
    let raf = 0
    let scrolled = false
    const began = performance.now()
    const follow = () => {
      const el = [...document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`)].find((x) => x.getClientRects().length)
      if (!el) {
        if (performance.now() - began > 800) return move(dir.current)
      } else {
        if (!scrolled) {
          // Clear of the sticky top bar, with room left for the card above or below.
          const box = el.getBoundingClientRect()
          const centre = (innerHeight - box.height) / 2
          const top = step.side === 'top' ? Math.max(centre, 270) : Math.max(84, Math.min(centre, innerHeight - box.height - 270))
          if (step.target !== 'bar') window.scrollTo(0, scrollY + box.top - top)
          scrolled = true
        }
        const r = el.getBoundingClientRect()
        // Leave room for the card, so a long part is lit only as far as it is useful.
        const room = innerHeight - Math.max(r.top, 0) - (step.side === 'bottom' ? 250 : 16)
        const next = { x: r.left - 6, y: r.top - 6, w: r.width + 12, h: Math.min(r.height, Math.max(room, 120)) + 12 }
        setRect((p) => (p && p.x === next.x && p.y === next.y && p.w === next.w && p.h === next.h ? p : next))
      }
      raf = requestAnimationFrame(follow)
    }
    raf = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(raf)
  }, [tour, screen, currentId]) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!rect || !step || !card.current) return
    const h = card.current.offsetHeight
    const w = card.current.offsetWidth
    const mid = rect.x + rect.w / 2 - w / 2
    let [x, y] =
      step.side === 'right' ? [rect.x + rect.w + GAP, rect.y] : step.side === 'left' ? [rect.x - w - GAP, rect.y] : step.side === 'top' ? [mid, rect.y - h - GAP] : [mid, rect.y + rect.h + GAP]
    // Not enough room on that side: use the other one.
    if (y < 12) y = rect.y + rect.h + GAP
    if (y + h > innerHeight - 12) y = rect.y - h - GAP
    setTip({ x: Math.max(12, Math.min(x, innerWidth - w - 12)), y: Math.max(12, Math.min(y, innerHeight - h - 12)) })
  }, [rect, step])

  useEffect(() => {
    if (tour === null) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      else if (e.key === 'ArrowRight') move(1)
      else if (e.key === 'ArrowLeft') move(-1)
      else if (e.key === 'Tab') {
        // Keep the keyboard inside the card while the page is dimmed.
        const b = [...(card.current?.querySelectorAll('button') ?? [])]
        if (!b.length) return
        const i = b.indexOf(document.activeElement as HTMLButtonElement)
        e.preventDefault()
        b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus()
        return
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (rect) card.current?.querySelector<HTMLButtonElement>('[data-next]')?.focus({ preventScroll: true })
  }, [tour, !!rect]) // eslint-disable-line react-hooks/exhaustive-deps

  if (tour === null || !step) return null
  const last = tour === STEPS.length - 1
  return (
    <div className="print:hidden">
      <div className={cn('fixed inset-0 z-[70]', !rect && 'bg-ink/50')} onClick={end} />
      {rect && (
        <div className="pointer-events-none fixed z-[71] rounded-2xl border-2 border-white shadow-[0_0_0_9999px_rgba(24,28,28,0.5)]" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />
      )}
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-label={`Tour, step ${tour + 1} of ${STEPS.length}: ${step.title}`}
        className={cn('fixed z-[72] max-w-[calc(100vw-24px)] rounded-xl border border-line bg-white p-5', !rect && 'invisible')}
        style={{ left: tip.x, top: tip.y, width: W }}
      >
        <p className="text-[13px] leading-[18px] font-medium text-brand">
          Step {tour + 1} of {STEPS.length}
        </p>
        <h2 className="display mt-1 text-[24px] leading-[28px]">{step.title}</h2>
        <p className="mt-2 text-[14px] leading-5 text-ink-2">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <span className="mr-auto flex gap-1" aria-hidden>
            {STEPS.map((_, i) => (
              <i key={i} className={cn('h-1.5 rounded-full', i === tour ? 'w-4 bg-brand' : 'w-1.5 bg-line')} />
            ))}
          </span>
          <Outline className="px-3 py-1.5" onClick={tour ? () => move(-1) : end}>
            {tour ? 'Back' : 'Skip'}
          </Outline>
          <span className="contents [&>button]:px-4 [&>button]:py-1.5">
            <Primary next onClick={() => move(1)}>
              {last ? 'Got it' : 'Next'}
            </Primary>
          </span>
        </div>
      </div>
    </div>
  )
}
