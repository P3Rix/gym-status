import Dexie, { type EntityTable } from 'dexie'

export interface Exercise {
  id: number
  name: string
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

// Pide al navegador que no borre los datos si se queda sin espacio.
navigator.storage?.persist?.().catch(() => {})

export function today(): string {
  const d = new Date()
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 10)
}

export function formatDate(date: string): string {
  if (date === today()) return 'Hoy'
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: y === new Date().getFullYear() ? undefined : 'numeric',
  })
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
    await db.exercises.bulkAdd(b.exercises!)
    await db.sets.bulkAdd(b.sets!)
  })
}
