import Dexie, { type EntityTable, type Table } from 'dexie'
import { DEFAULT_EXERCISES, type CategoryId } from './categories'

export interface Exercise {
  id: number
  name: string
  category: CategoryId
  /** Foto del ejercicio (reducida), guardada en el propio dispositivo. */
  image?: Blob
  /** Ilustración incluida en la app (public/exercises/<slug>-1|2.svg). La foto propia tiene prioridad. */
  illustration?: string
  createdAt: number
}

export interface Routine {
  id: number
  name: string
  /** Ejercicios en el orden en que se hacen. */
  exerciseIds: number[]
  /** Días de la semana asignados (0 = domingo … 6 = sábado, como Date.getDay()). */
  weekdays: number[]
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
  routines: EntityTable<Routine, 'id'>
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

// v3: rutinas.
db.version(3).stores({ routines: '++id, name' })

// v4: ilustraciones para los ejercicios por defecto (también si se renombraron después, se busca por nombre).
db.version(4).upgrade(async (tx) => {
  const table = tx.table('exercises') as Table<Exercise, number>
  for (const ex of await table.toArray()) {
    const slug = defaultIllustration(ex.name)
    if (slug && !ex.illustration) await table.update(ex.id, { illustration: slug })
  }
})

export function defaultIllustration(name: string): string | undefined {
  return DEFAULT_EXERCISES.find(([n]) => n.toLowerCase() === name.trim().toLowerCase())?.[2]
}

/** URL de la ilustración: posición inicial (1) o final (2). */
export function illustrationUrl(slug: string, pos: 1 | 2 = 2): string {
  return `${import.meta.env.BASE_URL}exercises/${slug}-${pos}.svg`
}

db.on('populate', (tx) => seedDefaults(tx.table('exercises') as Table<Exercise, number>))

async function seedDefaults(table: Table<Exercise, number>) {
  const names = new Set((await table.toArray()).map((e) => e.name.toLowerCase()))
  const now = Date.now()
  const missing = DEFAULT_EXERCISES.filter(([n]) => !names.has(n.toLowerCase())).map(
    ([name, category, illustration], i) => ({ name, category, illustration, createdAt: now + i }) as Exercise,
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

/** Borra un ejercicio, su historial y lo quita de las rutinas. */
export async function deleteExercise(id: number) {
  await db.transaction('rw', db.exercises, db.sets, db.routines, async () => {
    await db.sets.where('exerciseId').equals(id).delete()
    await db.exercises.delete(id)
    await db.routines.toCollection().modify((r) => {
      r.exerciseIds = r.exerciseIds.filter((x) => x !== id)
    })
  })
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

type StoredExercise = Omit<Exercise, 'image'> & { image?: string }

interface Backup {
  app: 'gym-status'
  version: 1 | 2
  exportedAt: string
  exercises: StoredExercise[]
  sets: WorkoutSet[]
  routines?: Routine[]
}

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = () => rej(r.error)
    r.readAsDataURL(b)
  })
}

async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob()
}

export async function exportData(): Promise<Backup> {
  const exercises = await db.exercises.toArray()
  return {
    app: 'gym-status',
    version: 2,
    exportedAt: new Date().toISOString(),
    exercises: await Promise.all(
      exercises.map(async ({ image, ...e }) => (image ? { ...e, image: await blobToDataUrl(image) } : e)),
    ),
    sets: await db.sets.toArray(),
    routines: await db.routines.toArray(),
  }
}

export async function importData(data: unknown): Promise<void> {
  const b = data as Partial<Backup>
  if (b?.app !== 'gym-status' || !Array.isArray(b.exercises) || !Array.isArray(b.sets)) {
    throw new Error('El archivo no es una copia de seguridad válida de Gym Status.')
  }
  // Las imágenes se convierten fuera de la transacción (IndexedDB no admite esperas externas dentro).
  const exercises: Exercise[] = await Promise.all(
    b.exercises.map(async ({ image, ...e }) => ({
      ...e,
      category:
        e.category ?? DEFAULT_EXERCISES.find(([n]) => n.toLowerCase() === e.name.toLowerCase())?.[1] ?? 'otros',
      illustration: e.illustration ?? defaultIllustration(e.name),
      ...(image ? { image: await dataUrlToBlob(image) } : {}),
    })),
  )
  await db.transaction('rw', db.exercises, db.sets, db.routines, async () => {
    await db.sets.clear()
    await db.exercises.clear()
    await db.routines.clear()
    await db.exercises.bulkAdd(exercises)
    await db.sets.bulkAdd(b.sets!)
    await db.routines.bulkAdd(b.routines ?? [])
  })
}
