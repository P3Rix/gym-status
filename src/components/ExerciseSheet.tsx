import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, ImagePlus, Trash2, X } from 'lucide-react'
import { CATEGORIES, ILLUSTRATIONS, type CategoryId } from '../categories'
import { db, illustrationUrl, type Exercise } from '../db'
import { resizeImage, useBlobUrl } from '../image'

interface Props {
  /** Si se pasa, edita ese ejercicio; si no, crea uno nuevo. */
  exercise?: Exercise
  defaultCategory?: CategoryId
  onClose: () => void
  onSaved?: (id: number) => void
}

export function ExerciseSheet({ exercise, defaultCategory, onClose, onSaved }: Props) {
  const [name, setName] = useState(exercise?.name ?? '')
  const [cat, setCat] = useState<CategoryId>(exercise?.category ?? defaultCategory ?? 'pecho')
  const [error, setError] = useState('')
  const [image, setImage] = useState<Blob | undefined>(exercise?.image)
  const [loadingImg, setLoadingImg] = useState(false)
  const [illustration, setIllustration] = useState<string | undefined>(exercise?.illustration)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const preview = useBlobUrl(image)

  async function pickImage(file: File) {
    setLoadingImg(true)
    try {
      setImage(await resizeImage(file))
    } catch {
      setError('No se pudo cargar esa imagen.')
    } finally {
      setLoadingImg(false)
    }
  }

  useEffect(() => {
    if (!exercise) inputRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, exercise])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const clash = await db.exercises
      .filter((x) => x.id !== exercise?.id && x.name.toLowerCase() === trimmed.toLowerCase())
      .first()
    if (clash) {
      setError(`"${clash.name}" ya existe.`)
      return
    }
    let id = exercise?.id
    // En Dexie, `image: undefined` en un update borra la foto.
    const data = { name: trimmed, category: cat, image, illustration }
    if (id) await db.exercises.update(id, data)
    else id = await db.exercises.add({ ...data, createdAt: Date.now() } as Exercise)
    onClose()
    onSaved?.(id!)
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>{exercise ? 'Editar ejercicio' : 'Nuevo ejercicio'}</h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <label className="field">
          <span>Nombre</span>
          <input
            ref={inputRef}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="p. ej. Press banca"
            enterKeyHint="done"
          />
        </label>
        {error && <p className="error">{error}</p>}

        <div className="field">
          <span>Grupo muscular</span>
          <div className="cat-picker">
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.id}
                className={`pill ${cat === c.id ? 'active' : ''}`}
                style={{ '--cat': c.color } as React.CSSProperties}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Foto (opcional)</span>
          {preview ? (
            <div className="photo-preview">
              <img src={preview} alt="" />
              <div className="photo-actions">
                <button type="button" className="icon-btn glass" aria-label="Cambiar foto" onClick={() => fileRef.current?.click()}>
                  <Camera size={18} />
                </button>
                <button type="button" className="icon-btn glass" aria-label="Quitar foto" onClick={() => setImage(undefined)}>
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="photo-drop" onClick={() => fileRef.current?.click()} disabled={loadingImg}>
              <ImagePlus size={22} />
              {loadingImg
                ? 'Procesando…'
                : illustration
                  ? 'Usar una foto tuya en vez del dibujo'
                  : 'Hacer foto o elegir de la galería'}
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void pickImage(f)
              e.target.value = ''
            }}
          />
        </div>

        <details className="field art-field" open={!exercise?.illustration && !image}>
          <summary>
            <span>Dibujo {image ? '(se muestra tu foto)' : ''}</span>
            <span className="art-current">
              {illustration ? (
                <img src={illustrationUrl(illustration)} alt="" />
              ) : (
                <span className="muted small">Ninguno</span>
              )}
              <span className="muted small">Cambiar</span>
            </span>
          </summary>
          <div className="art-grid">
            <button
              type="button"
              className={`art-tile none ${!illustration ? 'on' : ''}`}
              onClick={() => setIllustration(undefined)}
            >
              Ninguno
            </button>
            {[...ILLUSTRATIONS]
              .sort((a, b) => Number(b.cat === cat) - Number(a.cat === cat))
              .map((il) => (
                <button
                  type="button"
                  key={il.slug}
                  className={`art-tile ${illustration === il.slug ? 'on' : ''}`}
                  onClick={() => setIllustration(il.slug)}
                  title={il.label}
                >
                  <img src={illustrationUrl(il.slug)} alt={il.label} loading="lazy" />
                </button>
              ))}
          </div>
        </details>

        <button type="submit" className="btn primary big" disabled={!name.trim() || loadingImg}>
          {exercise ? 'Guardar cambios' : 'Crear ejercicio'}
        </button>
      </form>
    </div>
  )
}
