import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ChevronRight, Dumbbell, Flame, Plus, Search, Settings, X } from 'lucide-react'
import { db, formatDate, formatLongToday, formatWeight, groupByDate, today, type Exercise, type WorkoutSet } from '../db'
import { CATEGORIES, category, type CategoryId } from '../categories'
import { navigate } from '../router'
import { ExerciseSheet } from '../components/ExerciseSheet'

type Filter = 'todos' | CategoryId

interface LastInfo {
  date: string
  best: WorkoutSet
}

export function ExerciseList() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('todos')
  const [creating, setCreating] = useState(false)

  const exercises = useLiveQuery(() => db.exercises.toArray())
  const sets = useLiveQuery(() => db.sets.toArray())

  const last = new Map<number, LastInfo>()
  if (sets) {
    const byEx = new Map<number, WorkoutSet[]>()
    for (const s of sets) byEx.set(s.exerciseId, [...(byEx.get(s.exerciseId) ?? []), s])
    for (const [id, list] of byEx) {
      const [date, daySets] = groupByDate(list)[0]
      const best = daySets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a))
      last.set(id, { date, best })
    }
  }

  const todayStr = today()
  const todayCount = sets?.filter((s) => s.date === todayStr).length ?? 0
  const weekAgo = today(6)
  const weekDays = new Set(sets?.filter((s) => s.date >= weekAgo).map((s) => s.date)).size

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

  const dateLabel = formatLongToday()

  return (
    <>
      <header className="hero">
        <div className="hero-top">
          <div>
            <p className="eyebrow">{dateLabel}</p>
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

        <div className="search">
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ejercicio…"
          />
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
      </header>

      <main className="content">
        {exercises && sections.length === 0 && (
          <div className="empty">
            <Dumbbell size={40} strokeWidth={1.5} />
            <p>{q ? `Nada coincide con "${query.trim()}".` : 'No hay ejercicios en este grupo.'}</p>
            <button className="btn ghost" onClick={() => setCreating(true)}>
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

      <button className="fab" aria-label="Nuevo ejercicio" onClick={() => setCreating(true)}>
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

function ExerciseRow({ ex, last }: { ex: Exercise; last?: LastInfo }) {
  const c = category(ex.category)
  const isToday = last?.date === today()
  return (
    <li>
      <button className="row-item" onClick={() => navigate(`/ejercicio/${ex.id}`)}>
        <span className="avatar" style={{ '--cat': c.color } as React.CSSProperties}>
          {ex.name.charAt(0).toUpperCase()}
        </span>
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
