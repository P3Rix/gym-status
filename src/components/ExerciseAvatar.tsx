import { category } from '../categories'
import { illustrationUrl, type Exercise } from '../db'
import { useBlobUrl } from '../image'

/** Miniatura del ejercicio: tu foto, si no la ilustración incluida, y si no la inicial con el color del grupo. */
export function ExerciseAvatar({ ex, size = 42 }: { ex: Exercise; size?: number }) {
  const url = useBlobUrl(ex.image)
  const c = category(ex.category)
  const style = { '--cat': c.color, width: size, height: size } as React.CSSProperties
  if (url) {
    return (
      <span className="avatar has-img" style={style}>
        <img src={url} alt="" />
      </span>
    )
  }
  if (ex.illustration) {
    return (
      <span className="avatar has-art" style={style}>
        <img src={illustrationUrl(ex.illustration)} alt="" loading="lazy" />
      </span>
    )
  }
  return (
    <span className="avatar" style={style}>
      {ex.name.charAt(0).toUpperCase()}
    </span>
  )
}
