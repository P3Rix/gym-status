import Dexie, { type EntityTable, type Table } from 'dexie'
import { DEFAULT_EXERCISES, type CategoryId } from './categories'

export interface Exercise {
  id: number
  name: string
  category: CategoryId
  createdAt: number
}

export interface WorkoutSet {
  id: number
  exerciseId: number
  /** Fecha local en formato YYYY-MM-DD */
  date: string
  weight: number
  reps: number
  createdAt: number
}

export const db = new Dexie('gym-status') as Dexie & {
  exercises: EntityTable<Exercise, 'id'>
  sets: EntityTable<WorkoutSet, 'id'>
}

db.version(1).stores({
  exercises: '++id, &name',
  sets: '++id, exerciseId, date, [exerciseId+date]',
})

// v2: categorías + ejercicios por defecto (sin duplicar los que ya existan).
db.version(2)
  .stores({ exercises: '++id, &name, category' })
  .upgrade(async (tx) => {
    const table = tx.table('exercises') as Table<Exercise, number>
    const existing = await table.toArray()
    for (const ex of existing) {
      const match = DEFAULT_EXERCISES.find(([n]) => n.toLowerCase() === ex.name.toLowerCase())
      await table.update(ex.id, { category: match?.[1] ?? 'otros' })
    }
    await seedDefaults(table)
  })

db.on('populate', (tx) => seedDefaults(tx.table('exercises') as Table<Exercise, number>))

async function seedDefaults(table: Table<Exercise, number>) {
  const names = new Set((await table.toArray()).map((e) => e.name.toLowerCase()))
  const now = Date.now()
  const missing = DEFAULT_EXERCISES.filter(([n]) => !names.has(n.toLowerCase())).map(
    ([name, category], i) => ({ name, category, createdAt: now + i }) as Exercise,
  )
  await table.bulkAdd(missing)
}

// Pide al navegador que no borre los datos si se queda sin espacio.
navigator.storage?.persist?.().catch(() => {})

/** Fecha local YYYY-MM-DD de hoy (o de hace `daysAgo` días). */
export function today(daysAgo = 0): string {
  const d = new Date(Date.now() - daysAgo * 864e5)
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 10)
}

export function addSet(exerciseId: number, weight: number, reps: number) {
  return db.sets.add({ exerciseId, date: today(), weight, reps, createdAt: Date.now() } as WorkoutSet)
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function formatLongToday(): string {
  return cap(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))
}

export function formatDate(date: string): string {
  if (date === today()) return 'Hoy'
  if (date === today(1)) return 'Ayer'
  const [y, m, d] = date.split('-').map(Number)
  return cap(new Date(y, m - 1, d).toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: y === new Date().getFullYear() ? undefined : 'numeric',
  }))
}

export function formatWeight(w: number): string {
  return `${Number.isInteger(w) ? w : w.toFixed(1).replace(/\.0$/, '')} kg`
}

/** Agrupa series por fecha, de más reciente a más antigua. */
export function groupByDate(sets: WorkoutSet[]): [string, WorkoutSet[]][] {
  const map = new Map<string, WorkoutSet[]>()
  for (const s of [...sets].sort((a, b) => a.createdAt - b.createdAt)) {
    const list = map.get(s.date) ?? []
    list.push(s)
    map.set(s.date, list)
  }
  return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
}

interface Backup {
  app: 'gym-status'
  version: 1
  exportedAt: string
  exercises: Exercise[]
  sets: WorkoutSet[]
}

export async function exportData(): Promise<Backup> {
  return {
    app: 'gym-status',
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    sets: await db.sets.toArray(),
  }
}

export async function importData(data: unknown): Promise<void> {
  const b = data as Partial<Backup>
  if (b?.app !== 'gym-status' || !Array.isArray(b.exercises) || !Array.isArray(b.sets)) {
    throw new Error('El archivo no es una copia de seguridad válida de Gym Status.')
  }
  await db.transaction('rw', db.exercises, db.sets, async () => {
    await db.sets.clear()
    await db.exercises.clear()
    await db.exercises.bulkAdd(
      b.exercises!.map((e) => ({
        ...e,
        category:
          e.category ??
          DEFAULT_EXERCISES.find(([n]) => n.toLowerCase() === e.name.toLowerCase())?.[1] ??
          'otros',
      })),
    )
    await db.sets.bulkAdd(b.sets!)
  })
}
