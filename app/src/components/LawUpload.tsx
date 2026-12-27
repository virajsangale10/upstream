// Add a law from a PDF or Word file. The file is read in the browser, and a person confirms every number.
import { useRef, useState } from 'react'
import { FileText, LoaderCircle, Upload } from 'lucide-react'
import { findLaw } from '../rules/findLaw'
import { LAWS, type PayLaw, type Per } from '../rules/laws'
import { MAX_MB, readDoc } from '../rules/readDoc'
import { cn } from '../lib'
import { useStore } from '../state/store'
import { DateField, inputCls, Modal, Outline, Primary, TextLink } from './ui'

interface Line {
  use: boolean
  amount: string
  per: Per | ''
  from: string
  quote: string
}
const CURRENCIES = [...new Set(LAWS.map((l) => l.currency))].sort()
const blank: Line = { use: true, amount: '', per: '', from: '', quote: '' }
const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0

export default function LawUpload({ onClose, onAdded }: { onClose: () => void; onAdded?: (l: PayLaw) => void }) {
  const { addLaw, myLaws } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)
  const [file, setFile] = useState('')
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('')
  const [fullTime, setFullTime] = useState('40')
  const [payments, setPayments] = useState('12')
  const [lines, setLines] = useState<Line[]>([])
  const [limit, setLimit] = useState<{ on: boolean; hours: number; quote: string } | null>(null)

  const read = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    setError('')
    try {
      const g = findLaw(await readDoc(f))
      const known = LAWS.find((l) => l.code === g.code)
      const best = g.found[0]
      setFile(f.name)
      setName(known ? `${known.country} (my file)` : 'My law')
      setCurrency(best?.currency || known?.currency || '')
      setFullTime(String(known?.fullTime ?? 40))
      setPayments(String(known?.payments ?? 12))
      // Tick the best line, plus other dates for the same kind of rate.
      setLines(best ? g.found.map((x) => ({ use: x === best || (x.score >= best.score - 1 && x.per === best.per && !!x.from && x.from !== best.from), amount: x.amount % 1 ? x.amount.toFixed(2) : String(x.amount), per: x.per, from: x.from, quote: x.quote })) : [blank])
      setLimit(g.maxHours ? { on: true, ...g.maxHours } : null)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }
  const sample = async () => read(new File([await (await fetch('sample-law.pdf')).blob()], 'sample-law.pdf'))
  const edit = (i: number, p: Partial<Line>) => setLines(lines.map((l, k) => (k === i ? { ...l, ...p } : l)))

  const used = lines.filter((l) => l.use)
  const problem = !name.trim()
    ? 'Give this law a name.'
    : !currency
      ? 'Pick a currency.'
      : !used.length
        ? 'Tick at least one amount.'
        : used.some((l) => !num(l.amount))
          ? 'Fill in the amount.'
          : used.some((l) => !l.per)
            ? 'Say if the amount is per hour, day, week, month or year.'
            : new Set(used.map((l) => l.per)).size > 1
              ? 'Tick amounts of one kind only, for example all per hour.'
              : used.some((l) => !l.from)
                ? 'Pick the day it starts.'
                : new Set(used.map((l) => l.from)).size < used.length
                  ? 'Two amounts start on the same day. Tick only one of them.'
                  : ''
  const save = () => {
    const law: PayLaw = {
      code: `my-${Math.max(0, ...myLaws.map((l) => Number(l.code.slice(3)) || 0)) + 1}`,
      country: name.trim(),
      currency,
      per: used[0].per as Per,
      versions: used.map((l) => ({ from: l.from, rate: num(l.amount) })).sort((a, b) => a.from.localeCompare(b.from)),
      law: file,
      sourceName: 'Your file',
      sourceUrl: '',
      who: 'Whoever your file says it is for',
      watch: used[0].per === 'day' ? 'Daily pay is counted as 5 days a week.' : undefined,
      fullTime: Number(fullTime) || 40,
      payments: used[0].per === 'month' ? Number(payments) || 12 : undefined,
      maxHours: limit?.on ? limit.hours : undefined,
      custom: true,
    }
    addLaw(law)
    onAdded?.(law)
    onClose()
  }

  return (
    <Modal title={file ? 'Check what I found' : 'Use your own law'} onClose={onClose} wide>
      {!file ? (
        <div className="flex flex-col gap-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true) }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]) }}
            className={cn('flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center', over ? 'border-brand bg-brand-soft' : 'border-line bg-canvas hover:border-brand')}
          >
            {busy ? <LoaderCircle size={24} className="animate-spin text-brand" /> : <Upload size={24} className="text-brand" />}
            <b className="font-semibold">{busy ? 'Reading the file…' : 'Choose a PDF or Word file'}</b>
            <span className="text-[14px] leading-5 text-ink-2">Or drop it here. Up to {MAX_MB} MB.</span>
          </button>
          <input ref={input} type="file" accept=".pdf,.docx,.doc,.txt" aria-label="Law file" className="hidden" onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
          {error && <p role="alert" className="rounded-lg border border-stop/20 bg-stop-bg px-4 py-3 text-[14px] leading-5 text-stop">{error}</p>}
          <p className="text-[14px] leading-5">
            No file at hand? <TextLink onClick={sample}>Try a sample law</TextLink>
          </p>
          <p className="text-[13px] leading-[18px] text-ink-2">
            Upstream looks for minimum pay amounts, their start dates and a weekly hours limit. It uses fixed patterns, not AI, and it does not understand the rest of the law. Your file stays on this device.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <p className="flex items-center gap-2 text-[14px] leading-5 text-ink-2">
            <FileText size={16} className="shrink-0" /> <span className="min-w-0 truncate">{file}</span>
            <TextLink className="shrink-0" onClick={() => setFile('')}>Use another file</TextLink>
          </p>
          {lines[0]?.quote ? (
            <p>Compare each number with the text next to it. Only the ticked ones are used.</p>
          ) : (
            <p className="rounded-lg border border-amber/25 bg-amber-bg px-4 py-3 text-[14px] leading-5">I found no minimum pay amount in this file. You can type it in.</p>
          )}
          <ul className="flex flex-col gap-3">
            {lines.map((l, i) => (
              <li key={i} className={cn('rounded-xl border p-4', l.use ? 'border-brand/40 bg-brand-soft/40' : 'border-line')}>
                <div className="grid grid-cols-[20px_1fr_1fr] items-center gap-3 sm:grid-cols-[20px_1fr_1fr_1.2fr]">
                  <input type="checkbox" checked={l.use} onChange={(e) => edit(i, { use: e.target.checked })} aria-label={`Use ${l.amount || 'this amount'}`} className="size-[18px] accent-[#005c55]" />
                  <input value={l.amount} onChange={(e) => edit(i, { amount: e.target.value })} inputMode="decimal" placeholder="Amount" aria-label="Amount" className={inputCls} />
                  <select value={l.per} onChange={(e) => edit(i, { per: e.target.value as Per })} aria-label="Per" className={inputCls}>
                    <option value="">per…</option>
                    {(['hour', 'day', 'week', 'month', 'year'] as Per[]).map((p) => <option key={p} value={p}>per {p}</option>)}
                  </select>
                  <span className="col-span-2 col-start-2 sm:col-span-1 sm:col-start-auto"><DateField value={l.from} onChange={(v) => edit(i, { from: v })} label="Starts" /></span>
                </div>
                {l.quote && <p className="mt-3 text-[13px] leading-[18px] text-ink-2">"{l.quote}"</p>}
              </li>
            ))}
          </ul>
          {limit && (
            <label className="flex items-start gap-3 text-[14px] leading-5">
              <input type="checkbox" checked={limit.on} onChange={(e) => setLimit({ ...limit, on: e.target.checked })} className="mt-0.5 size-[18px] accent-[#005c55]" />
              <span>Also warn above {limit.hours} hours a week. <span className="text-[13px] text-ink-2">"{limit.quote}"</span></span>
            </label>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Small label="Name" className="col-span-2 sm:col-span-1"><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Small>
            <Small label="Currency">
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}><option value="">Pick one</option>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Small>
            {used[0]?.per !== 'hour' && <Small label="Full-time hours"><input value={fullTime} onChange={(e) => setFullTime(e.target.value)} inputMode="decimal" className={inputCls} /></Small>}
            {used[0]?.per === 'month' && <Small label="Payments a year"><input value={payments} onChange={(e) => setPayments(e.target.value)} inputMode="numeric" className={inputCls} /></Small>}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-4">
            {problem && <span className="mr-auto text-[14px] text-ink-2">{problem}</span>}
            <Outline onClick={onClose}>Cancel</Outline>
            <Primary disabled={!!problem} onClick={save}>These are right, use them</Primary>
          </div>
        </div>
      )}
    </Modal>
  )
}

const Small = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  <label className={cn('flex flex-col gap-1.5 text-[13px] leading-[18px] font-medium', className)}>{label}{children}</label>
)
