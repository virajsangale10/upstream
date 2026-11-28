import { useStore } from './state/store'
import PayChangeCheck from './screens/PayChangeCheck'
import RuleRadar from './screens/RuleRadar'
import Readiness from './screens/Readiness'
import RulePacks from './screens/RulePacks'
import Welcome from './screens/Welcome'

export default function App() {
  const { screen } = useStore()
  if (screen === 'welcome') return <Welcome />
  if (screen === 'radar') return <RuleRadar />
  if (screen === 'readiness') return <Readiness />
  if (screen === 'rules') return <RulePacks />
  return <PayChangeCheck />
}
