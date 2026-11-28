import type { ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { cn } from '../lib'
import { useStore, type Screen } from '../state/store'

export const MonoChip = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center rounded-[6px] bg-chip px-2 py-0.5 font-mono text-[11px] leading-4 font-medium whitespace-nowrap text-ink-2', className)}>{children}</span>
)

type Tone = 'green' | 'amber' | 'grey' | 'brand' | 'red'
const TONES: Record<Tone, [string, string, string]> = {
  green: ['bg-[#dcfce7]', 'bg-[#15803d]', 'text-[#14532d]'],
  amber: ['bg-amber-bg', 'bg-amber', 'text-amber-ink'],
  grey: ['bg-chip', 'bg-ink-3', 'text-ink-2'],
  brand: ['bg-brand-soft', 'bg-brand', 'text-brand'],
  red: ['bg-red-50', 'bg-red-600', 'text-red-800'],
}
export const DotChip = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] leading-[18px] font-medium whitespace-nowrap', TONES[tone][0], TONES[tone][2])}>
    <span className={cn('size-2 rounded-full', TONES[tone][1])} /> {children}
  </span>
)

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn('rounded-xl border border-line bg-white', className)}>{children}</div>
)

export const OutlineButton = ({ onClick, children, disabled }: { onClick?: () => void; children: ReactNode; disabled?: boolean }) => (
  <button disabled={disabled} onClick={onClick} className="rounded-lg border border-line bg-white px-[11px] py-[5px] text-[13px] leading-[18px] font-medium whitespace-nowrap text-ink hover:bg-subtle disabled:opacity-50">
    {children}
  </button>
)

const NAV: [Screen, string][] = [
  ['check', 'Pay changes'],
  ['radar', 'Rule-Change Radar'],
  ['readiness', 'Pay-Gap Readiness'],
  ['rules', 'Rule Packs'],
]

/** Top app shell from the Figma frames (Radar, Readiness, Rule Packs). */
export function TopNav({ chip }: { chip?: string }) {
  const { screen, go } = useStore()
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-6">
        <div className="flex min-w-0 items-center gap-6">
          <button onClick={() => go('welcome')} className="flex shrink-0 items-center gap-2">
            <span className="grid size-6 place-items-center rounded-lg bg-brand text-white">
              <ShieldCheck size={13} />
            </span>
            <span className="text-[13px] leading-[18px] font-semibold">Upstream</span>
          </button>
          <nav className="flex items-center gap-1 overflow-x-auto">
            {NAV.map(([s, label]) => (
              <button
                key={s}
                onClick={() => go(s)}
                className={cn('rounded-lg px-3 pt-2.5 pb-2 text-[13px] leading-[18px] font-medium whitespace-nowrap', screen === s ? 'bg-chip text-ink' : 'text-ink-2 hover:text-ink')}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
        {chip && <MonoChip className="hidden sm:inline-flex">{chip}</MonoChip>}
      </div>
    </header>
  )
}

export const PageHeader = ({ title, sub }: { title: string; sub: string }) => (
  <div className="flex flex-col gap-1.5">
    <h1 className="display text-[28px] leading-[34px]">{title}</h1>
    <p className="text-[13px] leading-[19px] text-ink-2">{sub}</p>
  </div>
)
