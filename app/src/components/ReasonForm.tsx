// Asks for the fact behind a pay difference. Used on a pay change and on the Pay gaps page. Figma: 13:514.
import { useState } from 'react'
import { BriefcaseBusiness, Clock, Info, Banknote, TrendingUp } from 'lucide-react'
import type { Justification } from '../domain/types'
import { reasonProblem } from '../engine/resolve'
import { narrator } from '../narrator/narrator'
import { cn } from '../lib'
import { inputCls, Primary } from './ui'

const REASONS = [
  { id: 'performance', label: 'Performance', Icon: TrendingUp },
  { id: 'market', label: 'Market pay', Icon: Banknote },
  { id: 'scope', label: 'Bigger job', Icon: BriefcaseBusiness },
  { id: 'tenure', label: 'Time in the job', Icon: Clock },
] as const

export default function ReasonForm({ who, question, note, onSave }: { who: string; question: string; note: string; onSave: (reason: Justification['reason'], text: string) => void }) {
  const [reason, setReason] = useState<Justification['reason']>('performance')
  const [fact, setFact] = useState('')
  const p = narrator.reasonPrompt(reason)
  const problem = reasonProblem(reason, fact)
  const short = problem !== null
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        if (!short) onSave(reason, narrator.composeReason(who, reason, fact))
      }}
    >
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 font-semibold">{question}</legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={reason === id}
              onClick={() => setReason(id)}
              className={cn('inline-flex items-center gap-1.5 rounded-full border px-[15px] py-[7px] text-[14px] leading-5 font-medium', reason === id ? 'border-brand/25 bg-brand-soft text-brand' : 'border-line bg-white text-ink-2 hover:border-brand/40')}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-2 font-semibold">
        {p.question}
        <textarea value={fact} onChange={(e) => setFact(e.target.value)} rows={2} placeholder={p.example} className={cn(inputCls, 'font-normal')} />
      </label>
      <div className="rounded-xl border border-brand/20 bg-brand-soft p-4">
        <p className="text-[13px] leading-[18px] font-medium text-brand">What we will save</p>
        <p className="mt-1.5">{narrator.composeReason(who, reason, fact.trim() ? fact : '______')}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex max-w-[420px] items-start gap-2 text-[13px] leading-[18px] font-medium text-ink-2">
          <Info size={16} className="mt-px shrink-0" /> {problem && fact ? problem : note}
        </p>
        <Primary type="submit" disabled={short}>
          Save reason
        </Primary>
      </div>
    </form>
  )
}
