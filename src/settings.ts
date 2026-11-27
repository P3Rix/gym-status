import { useSyncExternalStore } from 'react'

// Preferencias del dispositivo (no son datos de entrenamiento, así que van en localStorage).
export interface Prefs {
  restSeconds: number
  autoRest: boolean
}

const KEY = 'gym-status:prefs'
const DEFAULTS: Prefs = { restSeconds: 90, autoRest: true }
const listeners = new Set<() => void>()

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

let current = load()

export function getPrefs(): Prefs {
  return current
}

export function setPrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Sin almacenamiento: las preferencias duran solo esta sesión.
  }
  listeners.forEach((l) => l())
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    getPrefs,
  )
}
