/**
 * Textos de los avisos que aparecen cuando algo llega en vivo (mensaje del
 * médico, resultado nuevo). Puros, para poder probarlos sin la app.
 */

/** Recorta en una palabra entera y agrega "…": el aviso es una línea, no el mensaje completo. */
export function recortar(texto: string, max = 70): string {
  const t = texto.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const corte = t.slice(0, max)
  const espacio = corte.lastIndexOf(' ')
  return (espacio > max * 0.6 ? corte.slice(0, espacio) : corte).replace(/[\s.,;:]+$/, '') + '…'
}

export function avisoMensaje(medico: string | null | undefined, texto: string): string {
  const quien = medico ? medico : 'tu médico'
  const cuerpo = recortar(texto)
  return cuerpo ? `Mensaje nuevo de ${quien}: “${cuerpo}”` : `Mensaje nuevo de ${quien}`
}

export function avisoResultado(nombre: string | null | undefined): string {
  return nombre ? `Llegó tu resultado: ${nombre}` : 'Llegó un resultado nuevo'
}

/** Cuánto queda a la vista: lo suficiente para leerlo sin estar mirando la pantalla justo en ese momento. */
export const DURACION_AVISO_MS = 7000
