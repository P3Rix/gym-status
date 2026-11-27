import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { CalendarDays, ChevronRight, Dumbbell, Flame, ListChecks, Play, Plus, Search, Settings, X } from 'lucide-react'
import { db, formatDate, formatLongToday, formatWeight, today, type Exercise, type Routine } from '../db'
import { CATEGORIES, category, type CategoryId } from '../categories'
import { navigate } from '../router'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { ExerciseAvatar } from '../components/ExerciseAvatar'
import { lastByExercise, routineProgress, todayWeekday, weekdaysLabel, type LastInfo } from '../stats'

type Tab = 'ejercicios' | 'rutinas'

export function Home({ tab }: { tab: Tab }) {
  const [creating, setCreating] = useState(false)
  const [filter, setFilter] = useState<'todos' | CategoryId>('todos')

  const exercises = useLiveQuery(() => db.exercises.toArray())
  const sets = useLiveQuery(() => db.sets.toArray())
  const routines = useLiveQuery(() => db.routines.toArray())

  const todayStr = today()
  const todayCount = sets?.filter((s) => s.date === todayStr).length ?? 0
  const weekAgo = today(6)
  const weekDays = new Set(sets?.filter((s) => s.date >= weekAgo).map((s) => s.date)).size
  const todaysRoutines = routines?.filter((r) => r.weekdays.includes(todayWeekday())) ?? []

  const switchTab = (t: Tab) => navigate(t === 'rutinas' ? '/rutinas' : '/', { replace: true })

  return (
    <>
      <header className="hero">
        <div className="hero-top">
          <div>
            <p className="eyebrow">{formatLongToday()}</p>
            <h1>Entrenamiento</h1>
          </div>
          <button className="icon-btn glass" aria-label="Ajustes" onClick={() => navigate('/ajustes')}>
            <Settings size={20} />
          </button>
        </div>

        <div className="stats">
          <div className="stat">
            <Dumbbell size={18} />
            <div>
              <strong>{todayCount}</strong>
              <span>series hoy</span>
            </div>
          </div>
          <div className="stat">
            <Flame size={18} />
            <div>
              <strong>{weekDays}</strong>
              <span>{weekDays === 1 ? 'día esta semana' : 'días esta semana'}</span>
            </div>
          </div>
        </div>

        {todaysRoutines.map((r) => (
          <TodayRoutineCard key={r.id} routine={r} progress={routineProgress(r, sets)} />
        ))}

        <div className="segmented" role="tablist">
          <button role="tab" aria-selected={tab === 'ejercicios'} onClick={() => switchTab('ejercicios')}>
            <Dumbbell size={16} /> Ejercicios
          </button>
          <button role="tab" aria-selected={tab === 'rutinas'} onClick={() => switchTab('rutinas')}>
            <ListChecks size={16} /> Rutinas
            {routines && routines.length > 0 && <span className="count">{routines.length}</span>}
          </button>
        </div>
      </header>

      {tab === 'ejercicios' ? (
        <ExercisesTab
          exercises={exercises}
          last={lastByExercise(sets)}
          filter={filter}
          setFilter={setFilter}
          onCreate={() => setCreating(true)}
        />
      ) : (
        <RoutinesTab routines={routines} exercises={exercises} sets={sets} />
      )}

      <button
        className="fab"
        aria-label={tab === 'rutinas' ? 'Nueva rutina' : 'Nuevo ejercicio'}
        onClick={() => (tab === 'rutinas' ? navigate('/rutina/nueva') : setCreating(true))}
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      {creating && (
        <ExerciseSheet
          defaultCategory={filter === 'todos' ? undefined : filter}
          onClose={() => setCreating(false)}
          onSaved={(id) => navigate(`/ejercicio/${id}`)}
        />
      )}
    </>
  )
}

function TodayRoutineCard({ routine, progress }: { routine: Routine; progress: ReturnType<typeof routineProgress> }) {
  const finished = progress.total > 0 && progress.done === progress.total
  return (
    <button className="today-routine" onClick={() => navigate(`/rutina/${routine.id}`)}>
      <div className="today-routine-text">
        <span className="eyebrow-sm">
          <CalendarDays size={14} /> Hoy toca
        </span>
        <strong>{routine.name}</strong>
        <span className="muted">
          {finished
            ? '¡Rutina completada! 🎉'
            : `${progress.done} de ${progress.total} ejercicios hechos`}
        </span>
      </div>
      <span className="play">{finished ? <ListChecks size={22} /> : <Play size={22} fill="currentColor" />}</span>
      <span className="today-routine-bar" style={{ width: `${(progress.done / Math.max(1, progress.total)) * 100}%` }} />
    </button>
  )
}

function ExercisesTab({
  exercises,
  last,
  filter,
  setFilter,
  onCreate,
}: {
  exercises: Exercise[] | undefined
  last: Map<number, LastInfo>
  filter: 'todos' | CategoryId
  setFilter: (f: 'todos' | CategoryId) => void
  onCreate: () => void
}) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const visible = (exercises ?? [])
    .filter((e) => (filter === 'todos' || e.category === filter) && e.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))

  const recent =
    filter === 'todos' && !q
      ? visible
          .filter((e) => last.has(e.id))
          .sort((a, b) => last.get(b.id)!.date.localeCompare(last.get(a.id)!.date) || b.id - a.id)
          .slice(0, 5)
      : []

  const sections: { title: string; items: Exercise[] }[] = []
  if (recent.length) sections.push({ title: 'Recientes', items: recent })
  if (filter === 'todos' && !q) {
    for (const c of CATEGORIES) {
      const items = visible.filter((e) => e.category === c.id)
      if (items.length) sections.push({ title: c.label, items })
    }
  } else if (visible.length) {
    sections.push({ title: q ? 'Resultados' : category(filter).label, items: visible })
  }

  return (
    <main className="content">
      <div className="search">
        <Search size={18} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ejercicio…" />
        {query && (
          <button className="icon-btn small" aria-label="Limpiar" onClick={() => setQuery('')}>
            <X size={16} />
          </button>
        )}
      </div>

      <div className="filters">
        <button className={`pill ${filter === 'todos' ? 'active' : ''}`} onClick={() => setFilter('todos')}>
          Todos
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`pill ${filter === c.id ? 'active' : ''}`}
            style={{ '--cat': c.color } as React.CSSProperties}
            onClick={() => setFilter(filter === c.id ? 'todos' : c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {exercises && sections.length === 0 && (
        <div className="empty">
          <Dumbbell size={40} strokeWidth={1.5} />
          <p>{q ? `Nada coincide con "${query.trim()}".` : 'No hay ejercicios en este grupo.'}</p>
          <button className="btn ghost" onClick={onCreate}>
            Crear ejercicio
          </button>
        </div>
      )}

      {sections.map((sec) => (
        <section key={sec.title} className="group">
          <h2 className="group-title">{sec.title}</h2>
          <ul className="list">
            {sec.items.map((ex) => (
              <ExerciseRow key={ex.id} ex={ex} last={last.get(ex.id)} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

function ExerciseRow({ ex, last }: { ex: Exercise; last?: LastInfo }) {
  const isToday = last?.date === today()
  return (
    <li>
      <button className="row-item" onClick={() => navigate(`/ejercicio/${ex.id}`)}>
        <ExerciseAvatar ex={ex} />
        <span className="row-text">
          <span className="row-title">{ex.name}</span>
          <span className="row-sub">
            {last ? (
              <>
                <span className={isToday ? 'today-tag' : undefined}>{formatDate(last.date)}</span>
                {' · '}
                {formatWeight(last.best.weight)} × {last.best.reps}
              </>
            ) : (
              'Sin registros'
            )}
          </span>
        </span>
        <ChevronRight size={18} className="chev" />
      </button>
    </li>
  )
}

function RoutinesTab({
  routines,
  exercises,
  sets,
}: {
  routines: Routine[] | undefined
  exercises: Exercise[] | undefined
  sets: Parameters<typeof routineProgress>[1]
}) {
  if (!routines || !exercises) return null
  const byId = new Map(exercises.map((e) => [e.id, e]))
  const wd = todayWeekday()
  // Ordena por el próximo día de la semana asignado (hoy primero); las que no tienen día, al final.
  const nextIn = (r: Routine) =>
    r.weekdays.length ? Math.min(...r.weekdays.map((d) => (d - wd + 7) % 7)) : 99
  const sorted = [...routines].sort((a, b) => nextIn(a) - nextIn(b) || a.name.localeCompare(b.name, 'es'))

  return (
    <main className="content">
      {routines.length === 0 && (
        <div className="empty">
          <ListChecks size={40} strokeWidth={1.5} />
          <p>
            Crea rutinas como <em>"Día de pierna"</em> o <em>"Empuje"</em>, asígnales días de la semana y la app te
            dirá qué toca hoy.
          </p>
          <button className="btn primary" onClick={() => navigate('/rutina/nueva')}>
            <Plus size={18} /> Crear rutina
          </button>
        </div>
      )}

      {sorted.map((r) => {
        const p = routineProgress(r, sets)
        const exs = r.exerciseIds.map((id) => byId.get(id)).filter((e): e is Exercise => !!e)
        return (
          <button key={r.id} className="routine-card" onClick={() => navigate(`/rutina/${r.id}`)}>
            <div className="routine-head">
              <strong>{r.name}</strong>
              {r.weekdays.includes(wd) && <span className="tag up">Hoy</span>}
              <ChevronRight size={18} className="chev" />
            </div>
            <span className="muted small">
              <CalendarDays size={13} /> {weekdaysLabel(r.weekdays)} · {exs.length}{' '}
              {exs.length === 1 ? 'ejercicio' : 'ejercicios'}
            </span>
            <div className="avatar-stack">
              {exs.slice(0, 6).map((e) => (
                <ExerciseAvatar key={e.id} ex={e} size={32} />
              ))}
              {exs.length > 6 && <span className="avatar more">+{exs.length - 6}</span>}
            </div>
            {p.done > 0 && (
              <div className="progress">
                <span style={{ width: `${(p.done / Math.max(1, p.total)) * 100}%` }} />
              </div>
            )}
          </button>
        )
      })}
    </main>
  )
}
