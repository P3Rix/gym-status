import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, Check, ChevronRight, Pencil, Play, RotateCcw } from 'lucide-react'
import { db, formatDate, formatWeight, type Exercise } from '../db'
import { navigate } from '../router'
import { TopBar } from '../components/TopBar'
import { ExerciseAvatar } from '../components/ExerciseAvatar'
import { lastByExercise, routineProgress, weekdaysLabel } from '../stats'

export function RoutineDetail({ id }: { id: number }) {
  const routine = useLiveQuery(() => db.routines.get(id), [id], null)
  const exercises = useLiveQuery(() => db.exercises.toArray())
  const sets = useLiveQuery(() => db.sets.toArray())

  if (routine === undefined) {
    return (
      <>
        <TopBar title="No encontrada" />
        <main className="content">
          <div className="empty">
            <p>Esta rutina no existe.</p>
            <button className="btn ghost" onClick={() => navigate('/rutinas')}>
              Ver rutinas
            </button>
          </div>
        </main>
      </>
    )
  }
  if (routine === null || !exercises || !sets) return null

  const byId = new Map(exercises.map((e) => [e.id, e]))
  const exs = routine.exerciseIds.map((x) => byId.get(x)).filter((e): e is Exercise => !!e)
  const last = lastByExercise(sets)
  const { done, total, doneIds } = routineProgress(routine, sets)
  const next = exs.find((e) => !doneIds.has(e.id))
  const open = (e: Exercise) => navigate(`/rutina/${id}/ejercicio/${e.id}`)

  return (
    <>
      <TopBar
        title={routine.name}
        badge="Rutina"
        action={
          <button className="icon-btn glass" aria-label="Editar rutina" onClick={() => navigate(`/rutina/${id}/editar`)}>
            <Pencil size={18} />
          </button>
        }
      />
      <main className="content">
        <section className="card routine-summary">
          <span className="muted small">
            <CalendarDays size={14} /> {weekdaysLabel(routine.weekdays)}
          </span>
          <div className="routine-progress-row">
            <strong className="big-num">
              {done}
              <span>/{total}</span>
            </strong>
            <span className="muted">ejercicios hechos hoy</span>
          </div>
          <div className="progress">
            <span style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
          </div>
          {exs.length > 0 &&
            (next ? (
              <button className="btn primary big" onClick={() => open(next)}>
                <Play size={18} fill="currentColor" /> {done === 0 ? 'Empezar' : 'Continuar'}: {next.name}
              </button>
            ) : (
              <button className="btn ghost big" onClick={() => open(exs[0])}>
                <RotateCcw size={18} /> ¡Completada! Revisar desde el principio
              </button>
            ))}
        </section>

        {exs.length === 0 ? (
          <div className="empty">
            <p>Esta rutina aún no tiene ejercicios.</p>
            <button className="btn primary" onClick={() => navigate(`/rutina/${id}/editar`)}>
              Añadir ejercicios
            </button>
          </div>
        ) : (
          <ol className="list routine-list">
            {exs.map((e, i) => {
              const l = last.get(e.id)
              const isDone = doneIds.has(e.id)
              return (
                <li key={e.id} className={isDone ? 'done' : undefined}>
                  <button className="row-item" onClick={() => open(e)}>
                    <span className="step-index">{isDone ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                    <ExerciseAvatar ex={e} />
                    <span className="row-text">
                      <span className="row-title">{e.name}</span>
                      <span className="row-sub">
                        {l ? `${formatDate(l.date)} · ${formatWeight(l.best.weight)} × ${l.best.reps}` : 'Sin registros'}
                      </span>
                    </span>
                    <ChevronRight size={18} className="chev" />
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </main>
    </>
  )
}
