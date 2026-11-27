import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Minus,
  Pencil,
  Plus,
  Timer,
  Trash2,
  Trophy,
  TrendingUp,
  X,
} from 'lucide-react'
import { addSet, db, deleteExercise, formatDate, formatWeight, groupByDate, today, type WorkoutSet } from '../db'
import { category } from '../categories'
import { navigate } from '../router'
import { ProgressChart } from '../components/ProgressChart'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { Illustration } from '../components/Illustration'
import { TopBar } from '../components/TopBar'
import { isBetter } from '../stats'
import { useBlobUrl } from '../image'
import { usePrefs } from '../settings'
import { startRest } from '../timer'

const WEIGHT_STEP = 2.5

function parseNum(v: string): number {
  return Number(v.replace(',', '.'))
}

export function ExerciseDetail({ id, routineId }: { id: number; routineId?: number }) {
  const exercise = useLiveQuery(() => db.exercises.get(id), [id], null)
  const sets = useLiveQuery(() => db.sets.where('exerciseId').equals(id).toArray(), [id])
  const routine = useLiveQuery(() => (routineId ? db.routines.get(routineId) : undefined), [routineId])
  const prefs = usePrefs()
  const imageUrl = useBlobUrl(exercise?.image ?? undefined)
  const [photoOpen, setPhotoOpen] = useState(false)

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
    if (prefs.autoRest) startRest(prefs.restSeconds)
    setJustSaved(true)
    setTimeout(() => setJustSaved(false), 900)
  }

  async function removeSet(s: WorkoutSet) {
    if (confirm(`¿Borrar la serie ${formatWeight(s.weight)} × ${s.reps}?`)) await db.sets.delete(s.id)
  }

  async function remove() {
    if (!confirm(`¿Borrar "${exercise!.name}" y todo su historial (${sets!.length} series)?`)) return
    await deleteExercise(id)
    navigate('/', { replace: true })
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
  // Posición dentro de la rutina (si se abrió desde una).
  const routineIds = routine?.exerciseIds ?? []
  const pos = routineIds.indexOf(id)
  const prevId = pos > 0 ? routineIds[pos - 1] : undefined
  const nextId = pos >= 0 && pos < routineIds.length - 1 ? routineIds[pos + 1] : undefined
  const goTo = (exId: number) => navigate(`/rutina/${routineId}/ejercicio/${exId}`, { replace: true })

  const isNewRecord = valid && (!bestBeforeToday || isBetter(bestBeforeToday, { weight: w, reps: r } as WorkoutSet))

  return (
    <div style={{ '--cat': cat.color } as React.CSSProperties}>
      <TopBar
        title={exercise.name}
        badge={routine && pos >= 0 ? `${routine.name} · ${pos + 1}/${routineIds.length}` : cat.label}
        action={
          <button className="icon-btn glass" aria-label="Editar ejercicio" onClick={() => setEditing(true)}>
            <Pencil size={18} />
          </button>
        }
      />

      <main className="content">
        {imageUrl && (
          <button className="exercise-photo" onClick={() => setPhotoOpen(true)} aria-label="Ver foto">
            <img src={imageUrl} alt={exercise.name} />
          </button>
        )}

        {!imageUrl && exercise.illustration && <Illustration slug={exercise.illustration} name={exercise.name} />}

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

          {!prefs.autoRest && (
            <button className="btn ghost" onClick={() => startRest(prefs.restSeconds)}>
              <Timer size={18} /> Descanso {Math.floor(prefs.restSeconds / 60)}:
              {String(prefs.restSeconds % 60).padStart(2, '0')}
            </button>
          )}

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

        {routine && pos >= 0 && (
          <nav className="routine-nav">
            <button className="btn ghost" disabled={prevId === undefined} onClick={() => prevId && goTo(prevId)}>
              <ChevronLeft size={18} /> Anterior
            </button>
            {nextId !== undefined ? (
              <button className="btn primary" onClick={() => goTo(nextId)}>
                Siguiente <ChevronRight size={18} />
              </button>
            ) : (
              <button className="btn primary" onClick={() => navigate(`/rutina/${routineId}`, { replace: true })}>
                <Check size={18} /> Terminar
              </button>
            )}
          </nav>
        )}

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

        <div className="footer-actions">
          <button className="btn ghost" onClick={() => setEditing(true)}>
            <Camera size={16} /> {exercise.image ? 'Cambiar foto' : 'Añadir foto'}
          </button>
          <button className="btn danger" onClick={remove}>
            <Trash2 size={16} /> Borrar
          </button>
        </div>
      </main>

      {editing && <ExerciseSheet exercise={exercise} onClose={() => setEditing(false)} />}
      {photoOpen && imageUrl && (
        <div className="lightbox" onClick={() => setPhotoOpen(false)}>
          <img src={imageUrl} alt={exercise.name} />
          <button className="icon-btn glass" aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
      )}
    </div>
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
