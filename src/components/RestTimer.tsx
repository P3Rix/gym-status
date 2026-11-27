import { useEffect, useState } from 'react'
import { BellRing, Timer, X } from 'lucide-react'
import { adjustRest, stopRest, useRestTimer } from '../timer'

function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Barra flotante del descanso, visible en todas las pantallas mientras está activo. */
export function RestTimer() {
  const timer = useRestTimer()
  const [now, setNow] = useState(() => Date.now())

  // Refresco del contador.
  useEffect(() => {
    if (!timer || timer.done) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [timer])

  // Al terminar, el aviso se queda unos segundos y desaparece solo.
  useEffect(() => {
    if (!timer?.done) return
    const id = setTimeout(stopRest, 6000)
    return () => clearTimeout(id)
  }, [timer])

  // Mantiene la pantalla encendida mientras se descansa.
  useEffect(() => {
    if (!timer || timer.done || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let cancelled = false
    const acquire = () =>
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (cancelled) void l.release()
          else lock = l
        })
        .catch(() => {})
    acquire()
    const onVis = () => document.visibilityState === 'visible' && acquire()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVis)
      void lock?.release()
    }
  }, [timer])

  if (!timer) return null

  if (timer.done) {
    return (
      <div className="rest-bar done" role="alert" onClick={stopRest}>
        <BellRing size={22} />
        <div className="rest-text">
          <strong>¡Descanso terminado!</strong>
          <span>A por la siguiente serie</span>
        </div>
        <button className="icon-btn small" aria-label="Cerrar" onClick={stopRest}>
          <X size={18} />
        </button>
      </div>
    )
  }

  const left = Math.max(0, timer.endAt - now)
  const progress = 1 - left / timer.total
  const R = 19
  const C = 2 * Math.PI * R

  return (
    <div className="rest-bar" role="timer" aria-label={`Descanso: ${fmt(left)}`}>
      <div className="rest-ring">
        <svg viewBox="0 0 44 44">
          <circle cx="22" cy="22" r={R} className="ring-bg" />
          <circle
            cx="22"
            cy="22"
            r={R}
            className="ring-fg"
            strokeDasharray={C}
            strokeDashoffset={C * progress}
          />
        </svg>
        <Timer size={16} />
      </div>
      <div className="rest-text">
        <span>Descanso</span>
        <strong className="rest-time">{fmt(left)}</strong>
      </div>
      <button className="rest-adj" onClick={() => adjustRest(-15)}>
        −15
      </button>
      <button className="rest-adj" onClick={() => adjustRest(15)}>
        +15
      </button>
      <button className="icon-btn small" aria-label="Saltar descanso" onClick={stopRest}>
        <X size={18} />
      </button>
    </div>
  )
}
