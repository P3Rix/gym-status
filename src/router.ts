// Rutas con hash (#/ejercicio/3) para que el botón "atrás" de Android funcione.
export type Route = { name: 'home' } | { name: 'exercise'; id: number } | { name: 'settings' }

export function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, '')
  const m = h.match(/^ejercicio\/(\d+)$/)
  if (m) return { name: 'exercise', id: Number(m[1]) }
  if (h === 'ajustes') return { name: 'settings' }
  return { name: 'home' }
}

export function navigate(path: string) {
  location.hash = path
}

export function goBack() {
  if (history.length > 1) history.back()
  else navigate('/')
}
