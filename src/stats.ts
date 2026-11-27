import { groupByDate, today, type Routine, type WorkoutSet } from './db'

export interface LastInfo {
  date: string
  best: WorkoutSet
}

export function isBetter(a: WorkoutSet, b: WorkoutSet) {
  return b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps)
}

/** Para cada ejercicio: la fecha de su última sesión y la mejor serie de ese día. */
export function lastByExercise(sets: WorkoutSet[] | undefined): Map<number, LastInfo> {
  const out = new Map<number, LastInfo>()
  if (!sets) return out
  const byEx = new Map<number, WorkoutSet[]>()
  for (const s of sets) byEx.set(s.exerciseId, [...(byEx.get(s.exerciseId) ?? []), s])
  for (const [id, list] of byEx) {
    const [date, daySets] = groupByDate(list)[0]
    out.set(id, { date, best: daySets.reduce((a, b) => (isBetter(a, b) ? b : a)) })
  }
  return out
}

// Lunes primero, como en España. Los números son los de Date.getDay().
export const WEEKDAYS = [
  { day: 1, short: 'L', long: 'Lunes' },
  { day: 2, short: 'M', long: 'Martes' },
  { day: 3, short: 'X', long: 'Miércoles' },
  { day: 4, short: 'J', long: 'Jueves' },
  { day: 5, short: 'V', long: 'Viernes' },
  { day: 6, short: 'S', long: 'Sábado' },
  { day: 0, short: 'D', long: 'Domingo' },
]

export function weekdaysLabel(days: number[]): string {
  if (days.length === 0) return 'Sin día asignado'
  if (days.length === 7) return 'Todos los días'
  return WEEKDAYS.filter((w) => days.includes(w.day))
    .map((w) => (days.length > 2 ? w.long.slice(0, 3) : w.long))
    .join(', ')
}

export function todayWeekday(): number {
  return new Date().getDay()
}

/** Cuántos ejercicios de la rutina tienen alguna serie hoy. */
export function routineProgress(r: Routine, sets: WorkoutSet[] | undefined) {
  const t = today()
  const doneIds = new Set(sets?.filter((s) => s.date === t).map((s) => s.exerciseId))
  const done = r.exerciseIds.filter((id) => doneIds.has(id)).length
  return { done, total: r.exerciseIds.length, doneIds }
}
