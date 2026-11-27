import { useEffect, useState } from 'react'
import { ExerciseList } from './screens/ExerciseList'
import { ExerciseDetail } from './screens/ExerciseDetail'
import { Settings } from './screens/Settings'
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

  switch (route.name) {
    case 'exercise':
      return <ExerciseDetail key={route.id} id={route.id} />
    case 'settings':
      return <Settings />
    default:
      return <ExerciseList />
  }
}
