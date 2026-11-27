import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db, formatDate, formatWeight, groupByDate, today, type WorkoutSet } from '../db'
import { goBack, navigate } from '../router'
import { ProgressChart } from '../components/ProgressChart'

const WEIGHT_STEP = 2.5

function parseNum(v: string): number {
  return Number(v.replace(',', '.'))
}

export function ExerciseDetail({ id }: { id: number }) {
  const exercise = useLiveQuery(() => db.exercises.get(id), [id], null)
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(id).toArray(), [id])

  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [prefilled, setPrefilled] = useState(false)

  const todayStr = today()
  const groups = sets ? groupByDate(sets) : []
  const todaySets = groups.find(([d]) => d === todayStr)?.[1] ?? []
  const past = groups.filter(([d]) => d !== todayStr)
  const lastSession = past[0]

  // Rellena el formulario con lo último que hiciste (una sola vez, cuando cargan los datos).
  if (!prefilled && sets) {
    const ref = todaySets.at(-1) ?? lastSession?.[1][0]
    if (ref) {
      setWeight(String(ref.weight))
      setReps(String(ref.reps))
    }
    setPrefilled(true)
  }

  if (exercise === undefined) {
    return (
      <Header title="No encontrado">
        <main className="content">
          <p className="empty">Este ejercicio no existe.</p>
        </main>
      </Header>
    )
  }
  if (exercise === null || !sets) return null

  const w = parseNum(weight)
  const r = parseInt(reps, 10)
  const valid = weight !== '' && Number.isFinite(w) && w >= 0 && Number.isInteger(r) && r > 0

  async function addSet() {
    if (!valid) return
    await db.sets.add({ exerciseId: id, date: today(), weight: w, reps: r, createdAt: Date.now() } as WorkoutSet)
    navigator.vibrate?.(30)
  }

  async function removeSet(s: WorkoutSet) {
    if (confirm(`¿Borrar la serie ${formatWeight(s.weight)} × ${s.reps}?`)) await db.sets.delete(s.id)
  }

  async function rename() {
    const name = prompt('Nuevo nombre', exercise!.name)?.trim()
    if (!name || name === exercise!.name) return
    try {
      await db.exercises.update(id, { name })
    } catch {
      alert('Ya existe un ejercicio con ese nombre.')
    }
  }

  async function remove() {
    if (!confirm(`¿Borrar "${exercise!.name}" y todo su historial (${sets!.length} series)?`)) return
    await db.transaction('rw', db.exercises, db.sets, async () => {
      await db.sets.where('exerciseId').equals(id).delete()
      await db.exercises.delete(id)
    })
    navigate('/')
  }

  const step = (setter: (v: string) => void, value: string, delta: number, min: number) => {
    const n = parseNum(value)
    setter(String(Math.max(min, Math.round(((Number.isFinite(n) ? n : 0) + delta) * 100) / 100)))
  }

  const bestEver = sets.reduce<WorkoutSet | null>(
    (a, b) => (!a || b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a),
    null,
  )

  return (
    <Header title={exercise.name} onTitleClick={rename}>
      <main className="content">
        {lastSession ? (
          <section className="card highlight">
            <h2>Última vez · {formatDate(lastSession[0])}</h2>
            <SetChips sets={lastSession[1]} />
          </section>
        ) : (
          <p className="hint">Primera vez con este ejercicio. ¡A por ello!</p>
        )}

        <section className="card">
          <h2>Hoy</h2>
          <div className="steppers">
            <Stepper
              label="Peso (kg)"
              value={weight}
              onChange={setWeight}
              inputMode="decimal"
              onMinus={() => step(setWeight, weight, -WEIGHT_STEP, 0)}
              onPlus={() => step(setWeight, weight, WEIGHT_STEP, 0)}
            />
            <Stepper
              label="Repeticiones"
              value={reps}
              onChange={setReps}
              inputMode="numeric"
              onMinus={() => step(setReps, reps, -1, 1)}
              onPlus={() => step(setReps, reps, 1, 1)}
            />
          </div>
          <button className="btn primary big" disabled={!valid} onClick={addSet}>
            Guardar serie
          </button>

          {todaySets.length > 0 && (
            <ol className="today-sets">
              {todaySets.map((s, i) => (
                <li key={s.id}>
                  <span className="set-num">{i + 1}</span>
                  <span>
                    {formatWeight(s.weight)} × {s.reps}
                  </span>
                  <button className="icon-btn small" aria-label="Borrar serie" onClick={() => removeSet(s)}>
                    ✕
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>

        {groups.length >= 2 && (
          <section className="card">
            <h2>Progreso (peso máximo por día)</h2>
            <ProgressChart groups={groups} />
            {bestEver && (
              <p className="hint">
                Récord: {formatWeight(bestEver.weight)} × {bestEver.reps} ({formatDate(bestEver.date)})
              </p>
            )}
          </section>
        )}

        {past.length > 0 && (
          <section className="card">
            <h2>Historial</h2>
            <ul className="history">
              {past.map(([date, daySets]) => (
                <li key={date}>
                  <div className="history-date">{formatDate(date)}</div>
                  <SetChips sets={daySets} onRemove={removeSet} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="danger-zone">
          <button className="btn ghost" onClick={rename}>
            Renombrar
          </button>
          <button className="btn danger" onClick={remove}>
            Borrar ejercicio
          </button>
        </div>
      </main>
    </Header>
  )
}

function Header({
  title,
  onTitleClick,
  children,
}: {
  title: string
  onTitleClick?: () => void
  children: React.ReactNode
}) {
  return (
    <>
      <header className="topbar">
        <button className="icon-btn" aria-label="Volver" onClick={goBack}>
          ←
        </button>
        <h1 onClick={onTitleClick}>{title}</h1>
        <span className="icon-btn" aria-hidden />
      </header>
      {children}
    </>
  )
}

function SetChips({ sets, onRemove }: { sets: WorkoutSet[]; onRemove?: (s: WorkoutSet) => void }) {
  return (
    <div className="chips">
      {sets.map((s) => (
        <button key={s.id} className="chip" onClick={onRemove ? () => onRemove(s) : undefined} disabled={!onRemove}>
          {formatWeight(s.weight)} × {s.reps}
        </button>
      ))}
    </div>
  )
}

function Stepper(props: {
  label: string
  value: string
  onChange: (v: string) => void
  onMinus: () => void
  onPlus: () => void
  inputMode: 'decimal' | 'numeric'
}) {
  return (
    <label className="stepper">
      <span className="stepper-label">{props.label}</span>
      <div className="stepper-row">
        <button type="button" className="step-btn" onClick={props.onMinus} aria-label={`Menos ${props.label}`}>
          −
        </button>
        <input
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          inputMode={props.inputMode}
          onFocus={(e) => e.target.select()}
          placeholder="0"
        />
        <button type="button" className="step-btn" onClick={props.onPlus} aria-label={`Más ${props.label}`}>
          +
        </button>
      </div>
    </label>
  )
}
