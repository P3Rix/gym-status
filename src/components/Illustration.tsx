import { useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { illustrationUrl } from '../db'

/** Ilustración del ejercicio que alterna entre la posición inicial y la final. */
export function Illustration({ slug, name }: { slug: string; name: string }) {
  // Con "reducir movimiento" activado se muestran las dos posiciones lado a lado.
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  return (
    <figure className={`illustration ${playing ? 'playing' : ''}`}>
      <div className="illustration-frames">
        <img src={illustrationUrl(slug, 1)} alt={`${name}: posición inicial`} />
        <img src={illustrationUrl(slug, 2)} alt={`${name}: posición final`} className="frame-2" />
      </div>
      <button
        className="icon-btn small glass"
        aria-label={playing ? 'Pausar animación' : 'Reproducir animación'}
        onClick={() => setPlaying(!playing)}
      >
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <figcaption>Ilustración: Everkinetic · CC BY-SA 4.0</figcaption>
    </figure>
  )
}
