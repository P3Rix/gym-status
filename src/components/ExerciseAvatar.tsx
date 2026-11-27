import { category } from '../categories'
import type { Exercise } from '../db'
import { useBlobUrl } from '../image'

/** Miniatura del ejercicio: su foto si la tiene, o la inicial con el color del grupo. */
export function ExerciseAvatar({ ex, size = 42 }: { ex: Exercise; size?: number }) {
  const url = useBlobUrl(ex.image)
  const c = category(ex.category)
  return (
    <span
      className={`avatar ${url ? 'has-img' : ''}`}
      style={{ '--cat': c.color, width: size, height: size } as React.CSSProperties}
    >
      {url ? <img src={url} alt="" /> : ex.name.charAt(0).toUpperCase()}
    </span>
  )
}
