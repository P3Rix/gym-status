import { useEffect, useState } from 'react'
import { Home } from './screens/Home'
import { ExerciseDetail } from './screens/ExerciseDetail'
import { RoutineDetail } from './screens/RoutineDetail'
import { RoutineEdit } from './screens/RoutineEdit'
import { Settings } from './screens/Settings'
import { RestTimer } from './components/RestTimer'
import { parseHash, type Route } from './router'

export default function App() {
  const [route, setRoute] = useState<Route>(parseHash)

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return (
    <>
      <Screen route={route} />
      <RestTimer />
    </>
  )
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'exercise':
      return <ExerciseDetail key={`${route.routineId}-${route.id}`} id={route.id} routineId={route.routineId} />
    case 'routine':
      return <RoutineDetail key={route.id} id={route.id} />
    case 'routineEdit':
      return <RoutineEdit key={route.id ?? 'new'} id={route.id} />
    case 'settings':
      return <Settings />
    default:
      return <Home tab={route.tab} />
  }
}
