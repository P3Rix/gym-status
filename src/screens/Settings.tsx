import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { ArrowLeft, Download, ShieldCheck, Upload } from 'lucide-react'
import { db, exportData, importData, today } from '../db'
import { goBack } from '../router'

export function Settings() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const counts = useLiveQuery(async () => ({ ex: await db.exercises.count(), sets: await db.sets.count() }))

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
      <header className="topbar">
        <button className="icon-btn glass" aria-label="Volver" onClick={goBack}>
          <ArrowLeft size={20} />
        </button>
        <div className="topbar-title">
          <h1>Ajustes</h1>
        </div>
        <span className="icon-btn" aria-hidden />
      </header>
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
      </main>
    </>
  )
}
