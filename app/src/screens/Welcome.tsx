// Welcome: matches Figma frame "Welcome to Upstream" (UPSTREAM UI).
import { Gavel, Globe, ReceiptText, RefreshCw, ShieldCheck } from 'lucide-react'
import { useStore } from '../state/store'

export default function Welcome() {
  const { open, employees } = useStore()
  const countries = ['DE', 'ES', 'NL', 'IN'] as const
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-6 py-16">
      <article className="flex w-full max-w-[512px] flex-col gap-6 rounded-2xl border border-line bg-white p-[33px] shadow-[0px_20px_25px_-5px_rgba(0,0,0,0.1),0px_8px_10px_-6px_rgba(0,0,0,0.1)]">
        <header className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-lg bg-brand text-white">
              <ShieldCheck size={13} />
            </span>
            <span className="text-[13px] leading-[18px] font-semibold">Upstream</span>
          </div>
          <h1 className="display text-[28px] leading-[34px]">Catch pay errors before they reach payroll.</h1>
        </header>

        <ol className="flex flex-col gap-3 text-[13px] leading-[19px]">
          <li className="flex items-center justify-between rounded-xl border border-line bg-subtle px-[17px] py-[13px]">
            <span className="flex items-center gap-3">
              <Step icon={<RefreshCw size={13} />} /> 1. Connect HRIS (demo data loaded)
            </span>
            <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[12px] leading-4 font-medium tracking-[0.1px] text-[#14532d]" title={`${employees.length} synthetic Northwind Labs employees`}>
              Loaded
            </span>
          </li>
          <li className="flex flex-col gap-2.5 rounded-xl border border-line bg-subtle px-[17px] py-[13px]">
            <span className="flex items-center gap-3">
              <Step icon={<Globe size={13} />} /> 2. Pick countries: DE, ES, NL, IN
            </span>
            <span className="flex flex-wrap gap-1.5 pl-11">
              {countries.map((c) => (
                <span key={c} className="rounded-[6px] bg-brand px-2 py-0.5 font-mono text-[11px] leading-4 font-medium text-white">
                  {c}
                </span>
              ))}
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-xl border border-line bg-subtle px-[17px] py-[13px]">
            <Step icon={<ReceiptText size={13} />} /> 3. Run your first pay change check
          </li>
        </ol>

        <footer className="flex flex-col items-center gap-3 pt-1">
          <button onClick={() => open('PC-1042')} className="w-full rounded-lg bg-brand px-4 py-2.5 text-[13px] leading-[18px] font-medium text-white hover:bg-[#004a44]">
            Try a sample pay change
          </button>
          <p className="flex items-center gap-1.5 text-[12px] leading-4 font-medium tracking-[0.1px] text-ink-2">
            <Gavel size={13} className="text-brand" /> Rules from real law · every check cites its source.
          </p>
        </footer>
      </article>
    </main>
  )
}

const Step = ({ icon }: { icon: React.ReactNode }) => <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">{icon}</span>
