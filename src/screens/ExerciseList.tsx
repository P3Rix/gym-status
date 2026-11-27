import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { db, formatDate, formatWeight, groupByDate, type WorkoutSet } from '../db'
import { navigate } from '../router'

export function ExerciseList() {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')

  const exercises = useLiveQuery(() => db.exercises.toArray())
  const sets = useLiveQuery(() => db.sets.toArray())

  const lastByExercise = new Map<number, { date: string; best: WorkoutSet }>()
  if (sets) {
    const byEx = new Map<number, WorkoutSet[]>()
    for (const s of sets) byEx.set(s.exerciseId, [...(byEx.get(s.exerciseId) ?? []), s])
    for (const [id, list] of byEx) {
      const [date, daySets] = groupByDate(list)[0]
      const best = daySets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a))
      lastByExercise.set(id, { date, best })
    }
  }

  const sorted = (exercises ?? [])
    .filter((e) => e.name.toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a, b) => {
      // Los usados más recientemente primero; los nunca usados, por nombre.
      const da = lastByExercise.get(a.id)?.date ?? ''
      const dbb = lastByExercise.get(b.id)?.date ?? ''
      return dbb.localeCompare(da) || a.name.localeCompare(b.name, 'es')
    })

  async function add(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const existing = exercises?.find((x) => x.name.toLowerCase() === trimmed.toLowerCase())
    if (existing) {
      setError(`"${existing.name}" ya existe.`)
      return
    }
    const id = await db.exercises.add({ name: trimmed, createdAt: Date.now() } as never)
    setName('')
    setError('')
    navigate(`/ejercicio/${id}`)
  }

  return (
    <>
      <header className="topbar">
        <h1>Gym Status</h1>
        <button className="icon-btn" aria-label="Ajustes" onClick={() => navigate('/ajustes')}>
          ⚙️
        </button>
      </header>

      <main className="content">
        <form className="row" onSubmit={add}>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="Nuevo ejercicio (p. ej. Press banca)"
            enterKeyHint="done"
          />
          <button type="submit" className="btn primary" disabled={!name.trim()}>
            Añadir
          </button>
        </form>
        {error && <p className="error">{error}</p>}

        {exercises && exercises.length > 6 && (
          <input
            className="search"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Buscar…"
          />
        )}

        {exercises?.length === 0 && (
          <div className="empty">
            <p>Aún no tienes ejercicios.</p>
            <p>Añade el primero arriba y empieza a registrar tus series.</p>
          </div>
        )}

        <ul className="list">
          {sorted.map((ex) => {
            const last = lastByExercise.get(ex.id)
            return (
              <li key={ex.id}>
                <button className="list-item" onClick={() => navigate(`/ejercicio/${ex.id}`)}>
                  <span className="list-title">{ex.name}</span>
                  <span className="list-sub">
                    {last
                      ? `${formatDate(last.date)} · ${formatWeight(last.best.weight)} × ${last.best.reps}`
                      : 'Sin registros'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </main>
    </>
  )
}
