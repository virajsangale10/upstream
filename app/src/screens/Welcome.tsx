// First visit only. Figma: 13:1876.
import { CircleCheck } from 'lucide-react'
import { useStore } from '../state/store'
import { Brand, Card, EditNote, FactCheck, Outline, Primary, TextLink } from '../components/ui'

const STEPS = [
  [<EditNote />, '1 Enter a pay change'],
  [<FactCheck />, "2 See what's wrong"],
  [<CircleCheck size={24} className="text-brand" />, '3 Fix it and approve'],
] as const

export default function Welcome() {
  const { go, setTour } = useStore()
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="flex w-full max-w-[640px] flex-col gap-8">
        <Brand />
        <div className="flex flex-col gap-4">
          <h1 className="display text-[32px] leading-[38px]">Catch pay mistakes before payday.</h1>
          <p className="text-ink-2">Upstream checks every raise and job offer against the law while you enter it, and shows you how to fix it.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {STEPS.map(([icon, label]) => (
            <Card key={label} className="flex items-center gap-3 p-4 font-semibold sm:flex-col sm:items-start">
              {icon} {label}
            </Card>
          ))}
        </div>
        <div className="flex flex-wrap gap-4">
          <Primary onClick={() => setTour(0)}>Show me around (1 minute)</Primary>
          <Outline className="px-6 py-2.5" onClick={() => go('todo')}>
            Start with 5 examples
          </Outline>
          <Outline className="px-6 py-2.5" onClick={() => go('new')}>
            Check my own change
          </Outline>
        </div>
        <div className="-mt-3 flex flex-col items-start gap-8">
          <TextLink onClick={() => go('about')}>About this project</TextLink>
          <p className="w-full border-t border-line pt-4 text-[13px] font-medium text-ink-2">Demo with made-up people. The laws are real.</p>
        </div>
      </div>
    </main>
  )
}
