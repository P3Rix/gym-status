import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Plus, Search, Trash2, X } from 'lucide-react'
import { db, type Exercise, type Routine } from '../db'
import { CATEGORIES } from '../categories'
import { goBack, navigate } from '../router'
import { TopBar } from '../components/TopBar'
import { ExerciseAvatar } from '../components/ExerciseAvatar'
import { WEEKDAYS } from '../stats'

export function RoutineEdit({ id }: { id?: number }) {
  const existing = useLiveQuery(() => (id ? db.routines.get(id) : undefined), [id], null)
  const exercises = useLiveQuery(() => db.exercises.toArray())
  if ((id && existing === null) || !exercises) return null
  if (id && !existing) {
    return (
      <>
        <TopBar title="No encontrada" />
        <main className="content">
          <div className="empty">
            <p>Esta rutina no existe.</p>
            <button className="btn ghost" onClick={() => navigate('/rutinas', { replace: true })}>
              Ver rutinas
            </button>
          </div>
        </main>
      </>
    )
  }
  return <Form routine={existing ?? undefined} exercises={exercises} />
}

function Form({ routine, exercises }: { routine?: Routine; exercises: Exercise[] }) {
  const [name, setName] = useState(routine?.name ?? '')
  const [weekdays, setWeekdays] = useState<number[]>(routine?.weekdays ?? [])
  const [ids, setIds] = useState<number[]>(routine?.exerciseIds ?? [])
  const [picking, setPicking] = useState(false)

  const byId = new Map(exercises.map((e) => [e.id, e]))
  const selected = ids.map((x) => byId.get(x)).filter((e): e is Exercise => !!e)
  const valid = name.trim().length > 0

  const move = (i: number, d: -1 | 1) =>
    setIds((prev) => {
      const next = [...prev]
      ;[next[i], next[i + d]] = [next[i + d], next[i]]
      return next
    })

  async function save() {
    if (!valid) return
    const data = { name: name.trim(), weekdays, exerciseIds: ids }
    if (routine) {
      await db.routines.update(routine.id, data)
      goBack()
    } else {
      const newId = await db.routines.add({ ...data, createdAt: Date.now() } as Routine)
      navigate(`/rutina/${newId}`, { replace: true })
    }
  }

  async function remove() {
    if (!routine || !confirm(`¿Borrar la rutina "${routine.name}"? Tus ejercicios e historial no se borran.`)) return
    await db.routines.delete(routine.id)
    navigate('/rutinas', { replace: true })
  }

  return (
    <>
      <TopBar
        title={routine ? 'Editar rutina' : 'Nueva rutina'}
        action={
          <button className="icon-btn glass accent" aria-label="Guardar" disabled={!valid} onClick={save}>
            <Check size={20} strokeWidth={2.5} />
          </button>
        }
      />
      <main className="content">
        <label className="field">
          <span>Nombre</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="p. ej. Día de pierna"
            autoFocus={!routine}
          />
        </label>

        <div className="field">
          <span>Días de la semana</span>
          <div className="weekday-picker">
            {WEEKDAYS.map((w) => {
              const on = weekdays.includes(w.day)
              return (
                <button
                  key={w.day}
                  type="button"
                  aria-label={w.long}
                  aria-pressed={on}
                  className={on ? 'on' : undefined}
                  onClick={() => setWeekdays(on ? weekdays.filter((d) => d !== w.day) : [...weekdays, w.day])}
                >
                  {w.short}
                </button>
              )
            })}
          </div>
        </div>

        <div className="field">
          <span>
            Ejercicios {selected.length > 0 && `(${selected.length})`}
          </span>
          {selected.length > 0 && (
            <ol className="list edit-list">
              {selected.map((e, i) => (
                <li key={e.id}>
                  <span className="step-index">{i + 1}</span>
                  <ExerciseAvatar ex={e} size={36} />
                  <span className="row-title">{e.name}</span>
                  <span className="reorder">
                    <button className="icon-btn small" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp size={16} />
                    </button>
                    <button
                      className="icon-btn small"
                      aria-label="Bajar"
                      disabled={i === selected.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      className="icon-btn small"
                      aria-label="Quitar"
                      onClick={() => setIds(ids.filter((x) => x !== e.id))}
                    >
                      <X size={16} />
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <button className="btn ghost" onClick={() => setPicking(true)}>
            <Plus size={18} /> Añadir ejercicios
          </button>
        </div>

        <button className="btn primary big" disabled={!valid} onClick={save}>
          {routine ? 'Guardar cambios' : 'Crear rutina'}
        </button>
        {routine && (
          <button className="btn danger" onClick={remove}>
            <Trash2 size={16} /> Borrar rutina
          </button>
        )}
      </main>

      {picking && (
        <ExercisePicker
          exercises={exercises}
          selected={ids}
          onDone={(next) => {
            setIds(next)
            setPicking(false)
          }}
        />
      )}
    </>
  )
}

function ExercisePicker({
  exercises,
  selected,
  onDone,
}: {
  exercises: Exercise[]
  selected: number[]
  onDone: (ids: number[]) => void
}) {
  const [ids, setIds] = useState(selected)
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const toggle = (id: number) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])

  return (
    <div className="sheet-backdrop" onClick={() => onDone(ids)}>
      <div className="sheet tall" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>Añadir ejercicios</h2>
          <button className="btn primary small" onClick={() => onDone(ids)}>
            Listo ({ids.length})
          </button>
        </div>
        <div className="search">
          <Search size={18} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar…" />
        </div>
        <div className="picker-scroll">
          {CATEGORIES.map((c) => {
            const items = exercises
              .filter((e) => e.category === c.id && e.name.toLowerCase().includes(q))
              .sort((a, b) => a.name.localeCompare(b.name, 'es'))
            if (!items.length) return null
            return (
              <section key={c.id} className="group">
                <h3 className="group-title">{c.label}</h3>
                <ul className="list">
                  {items.map((e) => {
                    const pos = ids.indexOf(e.id)
                    return (
                      <li key={e.id}>
                        <button className="row-item" onClick={() => toggle(e.id)}>
                          <ExerciseAvatar ex={e} size={36} />
                          <span className="row-title">{e.name}</span>
                          <span className={`check ${pos >= 0 ? 'on' : ''}`}>{pos >= 0 ? pos + 1 : ''}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
