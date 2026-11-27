import { useEffect, useState } from 'react'

const MAX_SIDE = 800

/** Reduce una foto a máx. 800px y la comprime (WebP o JPEG) para que ocupe poco. */
export async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.82))
  if (blob && blob.type === 'image/webp') return blob
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo procesar la imagen'))), 'image/jpeg', 0.85),
  )
}

/** URL temporal para mostrar un Blob en un <img>, que se libera al desmontar. */
export function useBlobUrl(blob: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return
    const u = URL.createObjectURL(blob)
    // La URL es un recurso externo que hay que crear y liberar: el efecto es el sitio correcto.
    // oxlint-disable-next-line react/set-state-in-effect
    setUrl(u)
    return () => {
      URL.revokeObjectURL(u)
      setUrl(undefined)
    }
  }, [blob])
  return blob ? url : undefined
}
