import { useSyncExternalStore } from 'react'

export interface TimerState {
  /** Momento (ms) en que termina el descanso. */
  endAt: number
  /** Duración total, para dibujar el progreso. */
  total: number
  /** true cuando ha llegado a cero y se está mostrando el aviso. */
  done: boolean
}

const KEY = 'gym-status:timer'
const listeners = new Set<() => void>()
let state: TimerState | null = restore()
let fireTimeout: ReturnType<typeof setTimeout> | undefined
let audio: AudioContext | undefined

function restore(): TimerState | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as TimerState | null
    return s && s.endAt > Date.now() ? s : null
  } catch {
    return null
  }
}

function emit(next: TimerState | null) {
  state = next
  try {
    if (next && !next.done) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // ignorar
  }
  clearTimeout(fireTimeout)
  if (next && !next.done) fireTimeout = setTimeout(fire, Math.max(0, next.endAt - Date.now()))
  listeners.forEach((l) => l())
}

export function startRest(seconds: number) {
  // Se llama desde un toque del usuario: buen momento para "desbloquear" el audio.
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch {
    // sin audio
  }
  emit({ endAt: Date.now() + seconds * 1000, total: seconds * 1000, done: false })
}

export function adjustRest(deltaSeconds: number) {
  if (!state || state.done) return
  const endAt = Math.max(Date.now() + 1000, state.endAt + deltaSeconds * 1000)
  emit({ ...state, endAt, total: Math.max(state.total, endAt - Date.now()) })
}

export function stopRest() {
  emit(null)
}

function fire() {
  if (!state || state.done) return
  emit({ ...state, done: true })
  navigator.vibrate?.([250, 120, 250, 120, 400])
  beep()
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    navigator.serviceWorker?.ready
      .then((r) =>
        r.showNotification('Descanso terminado', {
          body: '¡A por la siguiente serie! 💪',
          tag: 'rest-timer',
          icon: 'icon-192.png',
        }),
      )
      .catch(() => {})
  }
}

function beep() {
  if (!audio) return
  const t = audio.currentTime
  for (const [i, freq] of [880, 880, 1320].entries()) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = freq
    osc.connect(gain).connect(audio.destination)
    const start = t + i * 0.22
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18)
    osc.start(start)
    osc.stop(start + 0.2)
  }
}

// Si se recargó la app con un descanso en marcha, reprograma el aviso.
if (state) emit(state)

export function useRestTimer(): TimerState | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}
