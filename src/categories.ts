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

export const DEFAULT_EXERCISES: [string, CategoryId][] = [
  ['Press banca', 'pecho'],
  ['Press inclinado con mancuernas', 'pecho'],
  ['Aperturas con mancuernas', 'pecho'],
  ['Cruce de poleas', 'pecho'],
  ['Fondos en paralelas', 'pecho'],
  ['Dominadas', 'espalda'],
  ['Jalón al pecho', 'espalda'],
  ['Remo con barra', 'espalda'],
  ['Remo en polea baja', 'espalda'],
  ['Peso muerto', 'espalda'],
  ['Sentadilla', 'piernas'],
  ['Prensa de piernas', 'piernas'],
  ['Zancadas', 'piernas'],
  ['Extensión de cuádriceps', 'piernas'],
  ['Curl femoral', 'piernas'],
  ['Hip thrust', 'piernas'],
  ['Elevación de gemelos', 'piernas'],
  ['Press militar', 'hombros'],
  ['Elevaciones laterales', 'hombros'],
  ['Pájaros', 'hombros'],
  ['Face pull', 'hombros'],
  ['Curl con barra', 'brazos'],
  ['Curl martillo', 'brazos'],
  ['Press francés', 'brazos'],
  ['Extensión de tríceps en polea', 'brazos'],
  ['Crunch en polea', 'core'],
  ['Elevación de piernas colgado', 'core'],
]
