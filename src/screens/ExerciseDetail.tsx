import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ArrowLeft, Check, History, Minus, Pencil, Plus, Trash2, Trophy, TrendingUp, X } from 'lucide-react'
import { addSet, db, formatDate, formatWeight, groupByDate, today, type WorkoutSet } from '../db'
import { category } from '../categories'
import { goBack, navigate } from '../router'
import { ProgressChart } from '../components/ProgressChart'
import { ExerciseSheet } from '../components/ExerciseSheet'

const WEIGHT_STEP = 2.5

function parseNum(v: string): number {
  return Number(v.replace(',', '.'))
}

function isBetter(a: WorkoutSet, b: WorkoutSet) {
  return b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps)
}

export function ExerciseDetail({ id }: { id: number }) {
  const exercise = useLiveQuery(() => db.exercises.get(id), [id], null)
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(id).toArray(), [id])

  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [prefilled, setPrefilled] = useState(false)
  const [editing, setEditing] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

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
      <>
        <TopBar title="No encontrado" />
        <main className="content">
          <div className="empty">
            <p>Este ejercicio no existe.</p>
            <button className="btn ghost" onClick={() => navigate('/')}>
              Ir al inicio
            </button>
          </div>
        </main>
      </>
    )
  }
  if (exercise === null || !sets) return null

  const cat = category(exercise.category)
  const w = parseNum(weight)
  const r = parseInt(reps, 10)
  const valid = weight !== '' && Number.isFinite(w) && w >= 0 && Number.isInteger(r) && r > 0

  const bestEver = sets.reduce<WorkoutSet | null>((a, b) => (!a || isBetter(a, b) ? b : a), null)
  const bestBeforeToday = past.flatMap(([, s]) => s).reduce<WorkoutSet | null>((a, b) => (!a || isBetter(a, b) ? b : a), null)
  const lastBest = lastSession?.[1].reduce((a, b) => (isBetter(a, b) ? b : a))

  async function save() {
    if (!valid) return
    await addSet(id, w, r)
    navigator.vibrate?.(30)
    setJustSaved(true)
    setTimeout(() => setJustSaved(false), 900)
  }

  async function removeSet(s: WorkoutSet) {
    if (confirm(`¿Borrar la serie ${formatWeight(s.weight)} × ${s.reps}?`)) await db.sets.delete(s.id)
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

  // Comparación de la serie que vas a guardar con tu mejor marca de la última sesión.
  let delta: { text: string; tone: 'up' | 'same' | 'down' } | null = null
  if (valid && lastBest) {
    const dw = Math.round((w - lastBest.weight) * 100) / 100
    if (dw > 0) delta = { text: `+${formatWeight(dw)} vs. última vez`, tone: 'up' }
    else if (dw < 0) delta = { text: `${formatWeight(dw)} vs. última vez`, tone: 'down' }
    else if (r > lastBest.reps) delta = { text: `+${r - lastBest.reps} reps vs. última vez`, tone: 'up' }
    else delta = { text: 'Igual que la última vez', tone: 'same' }
  }
  const isNewRecord = valid && (!bestBeforeToday || isBetter(bestBeforeToday, { weight: w, reps: r } as WorkoutSet))

  return (
    <div style={{ '--cat': cat.color } as React.CSSProperties}>
      <TopBar
        title={exercise.name}
        badge={cat.label}
        action={
          <button className="icon-btn glass" aria-label="Editar ejercicio" onClick={() => setEditing(true)}>
            <Pencil size={18} />
          </button>
        }
      />

      <main className="content">
        {lastSession ? (
          <section className="card last-card">
            <div className="card-head">
              <History size={16} />
              <h2>Última vez</h2>
              <span className="card-meta">{formatDate(lastSession[0])}</span>
            </div>
            <div className="chips big">
              {lastSession[1].map((s) => (
                <span key={s.id} className="chip">
                  <strong>{formatWeight(s.weight)}</strong> × {s.reps}
                </span>
              ))}
            </div>
          </section>
        ) : (
          <section className="card intro-card">
            <p>
              <strong>Primera vez con este ejercicio.</strong> Apunta tu primera serie y la próxima vez te la
              recordaremos.
            </p>
          </section>
        )}

        <section className="card log-card">
          <div className="card-head">
            <h2>Hoy</h2>
            {todaySets.length > 0 && (
              <span className="card-meta">
                {todaySets.length} {todaySets.length === 1 ? 'serie' : 'series'}
              </span>
            )}
          </div>

          <div className="steppers">
            <Stepper
              label="Peso"
              unit="kg"
              value={weight}
              onChange={setWeight}
              inputMode="decimal"
              onMinus={() => step(setWeight, weight, -WEIGHT_STEP, 0)}
              onPlus={() => step(setWeight, weight, WEIGHT_STEP, 0)}
            />
            <Stepper
              label="Repeticiones"
              unit="reps"
              value={reps}
              onChange={setReps}
              inputMode="numeric"
              onMinus={() => step(setReps, reps, -1, 1)}
              onPlus={() => step(setReps, reps, 1, 1)}
            />
          </div>

          <div className="compare">
            {isNewRecord && sets.length > 0 ? (
              <span className="tag up">
                <Trophy size={14} /> Nuevo récord
              </span>
            ) : (
              delta && <span className={`tag ${delta.tone}`}>{delta.text}</span>
            )}
          </div>

          <button className={`btn primary big ${justSaved ? 'saved' : ''}`} disabled={!valid} onClick={save}>
            {justSaved ? (
              <>
                <Check size={20} strokeWidth={3} /> Guardada
              </>
            ) : (
              'Guardar serie'
            )}
          </button>

          {todaySets.length > 0 && (
            <ol className="today-sets">
              {todaySets.map((s, i) => (
                <li key={s.id}>
                  <span className="set-num">{i + 1}</span>
                  <span className="set-val">
                    <strong>{formatWeight(s.weight)}</strong> × {s.reps}
                  </span>
                  <button className="icon-btn small" aria-label="Borrar serie" onClick={() => removeSet(s)}>
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>

        {groups.length >= 2 && (
          <section className="card">
            <div className="card-head">
              <TrendingUp size={16} />
              <h2>Progreso</h2>
              <span className="card-meta">peso máx. por día</span>
            </div>
            <ProgressChart groups={groups} />
            {bestEver && (
              <div className="record">
                <Trophy size={18} />
                <span>
                  Récord: <strong>{formatWeight(bestEver.weight)} × {bestEver.reps}</strong>
                </span>
                <span className="card-meta">{formatDate(bestEver.date)}</span>
              </div>
            )}
          </section>
        )}

        {past.length > 0 && (
          <section className="card">
            <div className="card-head">
              <h2>Historial</h2>
              <span className="card-meta">toca una serie para borrarla</span>
            </div>
            <ul className="history">
              {past.map(([date, daySets]) => (
                <li key={date}>
                  <div className="history-date">{formatDate(date)}</div>
                  <div className="chips">
                    {daySets.map((s) => (
                      <button key={s.id} className="chip" onClick={() => removeSet(s)}>
                        {formatWeight(s.weight)} × {s.reps}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <button className="btn danger" onClick={remove}>
          <Trash2 size={16} /> Borrar ejercicio
        </button>
      </main>

      {editing && <ExerciseSheet exercise={exercise} onClose={() => setEditing(false)} />}
    </div>
  )
}

function TopBar({ title, badge, action }: { title: string; badge?: string; action?: React.ReactNode }) {
  return (
    <header className="topbar">
      <button className="icon-btn glass" aria-label="Volver" onClick={goBack}>
        <ArrowLeft size={20} />
      </button>
      <div className="topbar-title">
        {badge && <span className="badge">{badge}</span>}
        <h1>{title}</h1>
      </div>
      {action ?? <span className="icon-btn" aria-hidden />}
    </header>
  )
}

function Stepper(props: {
  label: string
  unit: string
  value: string
  onChange: (v: string) => void
  onMinus: () => void
  onPlus: () => void
  inputMode: 'decimal' | 'numeric'
}) {
  return (
    <div className="stepper">
      <span className="stepper-label">{props.label}</span>
      <div className="stepper-value">
        <input
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          inputMode={props.inputMode}
          onFocus={(e) => e.target.select()}
          placeholder="0"
          aria-label={props.label}
          // El punto decimal es más estrecho que un dígito.
          style={{ width: `${Math.max(1, props.value.replace(/[.,]/g, '').length + (/[.,]/.test(props.value) ? 0.35 : 0)) + 0.15}ch` }}
        />
        <span className="unit">{props.unit}</span>
      </div>
      <div className="stepper-btns">
        <button type="button" onClick={props.onMinus} aria-label={`Menos ${props.label}`}>
          <Minus size={20} />
        </button>
        <button type="button" onClick={props.onPlus} aria-label={`Más ${props.label}`}>
          <Plus size={20} />
        </button>
      </div>
    </div>
  )
}
