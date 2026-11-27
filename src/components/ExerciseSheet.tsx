import { useEffect, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { CATEGORIES, type CategoryId } from '../categories'
import { db, type Exercise } from '../db'

interface Props {
  /** Si se pasa, edita ese ejercicio; si no, crea uno nuevo. */
  exercise?: Exercise
  defaultCategory?: CategoryId
  onClose: () => void
  onSaved?: (id: number) => void
}

export function ExerciseSheet({ exercise, defaultCategory, onClose, onSaved }: Props) {
  const [name, setName] = useState(exercise?.name ?? '')
  const [cat, setCat] = useState<CategoryId>(exercise?.category ?? defaultCategory ?? 'pecho')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const clash = await db.exercises
      .filter((x) => x.id !== exercise?.id && x.name.toLowerCase() === trimmed.toLowerCase())
      .first()
    if (clash) {
      setError(`"${clash.name}" ya existe.`)
      return
    }
    let id = exercise?.id
    if (id) await db.exercises.update(id, { name: trimmed, category: cat })
    else id = await db.exercises.add({ name: trimmed, category: cat, createdAt: Date.now() } as Exercise)
    onClose()
    onSaved?.(id!)
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>{exercise ? 'Editar ejercicio' : 'Nuevo ejercicio'}</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <label className="field">
          <span>Nombre</span>
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="p. ej. Press banca"
            enterKeyHint="done"
          />
        </label>
        {error && <p className="error">{error}</p>}

        <div className="field">
          <span>Grupo muscular</span>
          <div className="cat-picker">
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.id}
                className={`pill ${cat === c.id ? 'active' : ''}`}
                style={{ '--cat': c.color } as React.CSSProperties}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" className="btn primary big" disabled={!name.trim()}>
          {exercise ? 'Guardar cambios' : 'Crear ejercicio'}
        </button>
      </form>
    </div>
  )
}
