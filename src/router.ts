// Rutas con hash (#/ejercicio/3) para que el botón "atrás" de Android funcione.
export type Route =
  | { name: 'home'; tab: 'ejercicios' | 'rutinas' }
  | { name: 'exercise'; id: number; routineId?: number }
  | { name: 'routine'; id: number }
  | { name: 'routineEdit'; id?: number }
  | { name: 'settings' }

export function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, '')
  let m: RegExpMatchArray | null
  if ((m = h.match(/^ejercicio\/(\d+)$/))) return { name: 'exercise', id: Number(m[1]) }
  if ((m = h.match(/^rutina\/(\d+)\/ejercicio\/(\d+)$/)))
    return { name: 'exercise', id: Number(m[2]), routineId: Number(m[1]) }
  if ((m = h.match(/^rutina\/(\d+)\/editar$/))) return { name: 'routineEdit', id: Number(m[1]) }
  if (h === 'rutina/nueva') return { name: 'routineEdit' }
  if ((m = h.match(/^rutina\/(\d+)$/))) return { name: 'routine', id: Number(m[1]) }
  if (h === 'ajustes') return { name: 'settings' }
  if (h === 'rutinas') return { name: 'home', tab: 'rutinas' }
  return { name: 'home', tab: 'ejercicios' }
}

export function navigate(path: string, { replace = false } = {}) {
  if (replace) {
    history.replaceState(history.state, '', `#${path}`)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    location.hash = path
  }
}

export function goBack() {
  if (history.length > 1) history.back()
  else navigate('/')
}
