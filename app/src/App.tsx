import { useStore } from './state/store'
import { Toast } from './components/ui'
import Tour from './components/Tour'
import Todo from './screens/Todo'
import NewCheck from './screens/NewCheck'
import PayChangeCheck from './screens/PayChangeCheck'
import RuleRadar from './screens/RuleRadar'
import Readiness from './screens/Readiness'
import RulePacks from './screens/RulePacks'
import Welcome from './screens/Welcome'
import Help from './screens/Help'
import Explainer from './screens/Explainer'

export default function App() {
  const { screen, currentId } = useStore()
  const page = {
    welcome: <Welcome />,
    todo: <Todo />,
    new: <NewCheck />,
    check: <PayChangeCheck key={currentId} />,
    radar: <RuleRadar />,
    readiness: <Readiness />,
    rules: <RulePacks />,
    explain: <Help tab="how" />,
    about: <Help tab="about" />,
    guide: <Explainer />,
  }[screen]
  return (
    <>
      {page}
      <Toast />
      <Tour />
    </>
  )
}
