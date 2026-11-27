export const CATEGORIES = [
  { id: 'pecho', label: 'Pecho', color: '#f97316' },
  { id: 'espalda', label: 'Espalda', color: '#3b82f6' },
  { id: 'piernas', label: 'Piernas', color: '#a855f7' },
  { id: 'hombros', label: 'Hombros', color: '#eab308' },
  { id: 'brazos', label: 'Brazos', color: '#ec4899' },
  { id: 'core', label: 'Core', color: '#14b8a6' },
  { id: 'otros', label: 'Otros', color: '#64748b' },
] as const

export type CategoryId = (typeof CATEGORIES)[number]['id']

export function category(id: string | undefined) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1]
}

/**
 * Ejercicios por defecto: [nombre, grupo, ilustración].
 * Las ilustraciones (public/exercises/<slug>-1.svg y -2.svg) son de Everkinetic, CC BY-SA 4.0.
 */
export const DEFAULT_EXERCISES: [string, CategoryId, string?][] = [
  ['Press banca', 'pecho', 'bench-press'],
  ['Press inclinado con mancuernas', 'pecho', 'dumbbell-incline-bench-press'],
  ['Aperturas con mancuernas', 'pecho', 'dumbbell-flys'],
  ['Cruce de poleas', 'pecho', 'cable-crossover'],
  ['Fondos en paralelas', 'pecho', 'chest-dips'],
  ['Dominadas', 'espalda', 'pull-ups'],
  ['Jalón al pecho', 'espalda', 'underhand-pull-downs'],
  ['Remo con barra', 'espalda', 'reverse-grips-bent-over-barbell-rows'],
  ['Remo en polea baja', 'espalda', 'seated-cable-rows'],
  ['Peso muerto', 'espalda', 'barbell-dead-lifts'],
  ['Sentadilla', 'piernas', 'barbell-squat'],
  ['Prensa de piernas', 'piernas', 'leg-press'],
  ['Zancadas', 'piernas', 'dumbbell-lunges'],
  ['Extensión de cuádriceps', 'piernas', 'leg-extensions'],
  ['Curl femoral', 'piernas', 'lying-leg-curl-machine'],
  ['Hip thrust', 'piernas'],
  ['Elevación de gemelos', 'piernas', 'standing-calf-raises-using-machine'],
  ['Press militar', 'hombros', 'seated-military-press'],
  ['Elevaciones laterales', 'hombros', 'lateral-dumbbell-raises'],
  ['Pájaros', 'hombros', 'bent-over-rear-deltoid-raise-with-head-on-bench'],
  ['Face pull', 'hombros'],
  ['Curl con barra', 'brazos', 'biceps-curls-with-barbell'],
  ['Curl martillo', 'brazos', 'biceps-hammer-curl-with-dumbbell'],
  ['Press francés', 'brazos', 'lying-close-grip-triceps-press-to-chin-with-barbell'],
  ['Extensión de tríceps en polea', 'brazos', 'triceps-pushdown-with-cable'],
  ['Crunch en polea', 'core', 'seated-ab-crunch-with-cable'],
  ['Elevación de piernas colgado', 'core'],
]

/** Ilustraciones disponibles para elegir en cualquier ejercicio. */
export const ILLUSTRATIONS = DEFAULT_EXERCISES.filter(([, , slug]) => slug).map(([label, cat, slug]) => ({
  slug: slug!,
  label,
  cat,
}))
