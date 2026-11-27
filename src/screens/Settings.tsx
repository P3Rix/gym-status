import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Bell, Download, Info, ShieldCheck, Timer, Upload } from 'lucide-react'
import { db, exportData, importData, today } from '../db'
import { TopBar } from '../components/TopBar'
import { setPrefs, usePrefs } from '../settings'

const REST_OPTIONS = [45, 60, 90, 120, 150, 180, 240]
const fmtRest = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)

export function Settings() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const counts = useLiveQuery(async () => ({ ex: await db.exercises.count(), sets: await db.sets.count() }))
  const prefs = usePrefs()
  const [notif, setNotif] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))

  async function doExport() {
    const data = JSON.stringify(await exportData(), null, 2)
    const name = `gym-status-${today()}.json`
    const file = new File([data], name, { type: 'application/json' })

    // En Android permite mandarlo directamente a Drive, WhatsApp, etc.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Copia de Gym Status' })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }

  async function doImport(file: File) {
    if (!confirm('Esto reemplazará TODOS tus datos actuales por los del archivo. ¿Continuar?')) return
    try {
      await importData(JSON.parse(await file.text()))
      setMsg('Datos importados correctamente.')
    } catch (e) {
      setMsg(e instanceof SyntaxError ? 'El archivo no es un JSON válido.' : (e as Error).message)
    }
  }

  return (
    <>
      <TopBar title="Ajustes" />
      <main className="content">
        {counts && (
          <div className="stats">
            <div className="stat">
              <div>
                <strong>{counts.ex}</strong>
                <span>ejercicios</span>
              </div>
            </div>
            <div className="stat">
              <div>
                <strong>{counts.sets}</strong>
                <span>series registradas</span>
              </div>
            </div>
          </div>
        )}

        <section className="card">
          <div className="card-head">
            <Timer size={16} />
            <h2>Descanso entre series</h2>
          </div>
          <div className="cat-picker">
            {REST_OPTIONS.map((sec) => (
              <button
                key={sec}
                className={`pill ${prefs.restSeconds === sec ? 'active' : ''}`}
                onClick={() => setPrefs({ restSeconds: sec })}
              >
                {fmtRest(sec)}
              </button>
            ))}
          </div>
          <label className="switch-row">
            <span>
              <strong>Empezar solo al guardar una serie</strong>
              <span className="hint">Si lo desactivas, tendrás un botón para iniciarlo cuando quieras.</span>
            </span>
            <input
              type="checkbox"
              className="switch"
              checked={prefs.autoRest}
              onChange={(e) => setPrefs({ autoRest: e.target.checked })}
            />
          </label>
          {notif !== 'unsupported' && (
            <div className="switch-row">
              <span>
                <strong>
                  <Bell size={14} /> Avisar con notificación
                </strong>
                <span className="hint">
                  {notif === 'granted'
                    ? 'Activado: si sales de la app (p. ej. a la música), te llegará un aviso al acabar el descanso.'
                    : notif === 'denied'
                      ? 'Bloqueado. Actívalo en los ajustes de Chrome → Notificaciones para este sitio.'
                      : 'Útil si cambias a otra app mientras descansas.'}
                </span>
              </span>
              {notif === 'default' && (
                <button
                  className="btn ghost small"
                  onClick={async () => setNotif(await Notification.requestPermission())}
                >
                  Activar
                </button>
              )}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <ShieldCheck size={16} />
            <h2>Copia de seguridad</h2>
          </div>
          <p className="hint">
            Tus datos se guardan solo en este móvil. Exporta una copia de vez en cuando por si cambias de móvil o
            borras los datos del navegador.
          </p>
          <div className="row">
            <button className="btn primary" onClick={doExport}>
              <Download size={18} /> Exportar
            </button>
            <button className="btn ghost" onClick={() => fileRef.current?.click()}>
              <Upload size={18} /> Importar
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) doImport(f)
              e.target.value = ''
            }}
          />
          {msg && <p className="hint">{msg}</p>}
        </section>

        <section className="card">
          <div className="card-head">
            <Info size={16} />
            <h2>Créditos</h2>
          </div>
          <p className="hint">
            Ilustraciones de ejercicios: <a href="https://github.com/everkinetic/data">Everkinetic</a> (Greg Priday y
            colaboradores), con licencia{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a>. Adaptadas al tema oscuro
            (fondo eliminado, trazo aclarado); las versiones adaptadas mantienen la misma licencia.{' '}
            <a href={`${import.meta.env.BASE_URL}exercises/LICENSE.md`}>Detalles</a>.
          </p>
          <p className="hint">Iconos: Lucide (ISC) · Fuente: Inter (SIL OFL).</p>
        </section>
      </main>
    </>
  )
}
