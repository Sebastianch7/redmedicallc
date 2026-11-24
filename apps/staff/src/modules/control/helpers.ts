import type { Conversacion, PatientMessageRaw } from './types'

/** Igual a `cclean()` de index.html:5870 — saca el prefijo de datos de demostración. */
export function cclean(s: string | null | undefined): string {
  return (s || '').replace('🔵 EJEMPLO - ', '').replace('🔵 EJEMPLO -', '').trim()
}

/** Igual a `ctrlInitials()` de index.html:5871. */
export function ctrlInitials(n: string | null | undefined): string {
  const limpio = cclean(n)
  const p = limpio.split(' ').filter(Boolean)
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase()
}

/** Igual a `ctrlTime()` de index.html:5872 — hora si es hoy, "Nd" si es esta semana, si no dd/mm. */
export function ctrlTime(s: string, ahora: Date = new Date()): string {
  const d = new Date(s)
  const df = (ahora.getTime() - d.getTime()) / 86400000
  if (df < 1) return d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
  if (df < 7) return Math.floor(df) + 'd'
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit' })
}

/** Igual a `ctrlDateTime()` de index.html:5873. */
export function ctrlDateTime(s: string): string {
  const d = new Date(s)
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Igual a la parte de `renderControlList()` que arma la lista de
 * conversaciones (index.html:5942-5949): agrupa por paciente, toma el
 * último mensaje de cada uno, y ordena por no-leídos primero y luego por
 * fecha del último mensaje.
 */
export function agruparConversaciones(msgs: PatientMessageRaw[]): Conversacion[] {
  const porPaciente: Record<string, PatientMessageRaw[]> = {}
  msgs.forEach((m) => {
    ;(porPaciente[m.patient_id] = porPaciente[m.patient_id] || []).push(m)
  })
  return Object.keys(porPaciente)
    .map((pid) => {
      const arr = porPaciente[pid].slice().sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      const ultimo = arr[arr.length - 1]
      const noLeidos = arr.filter((x) => x.sender === 'paciente' && !x.read).length
      return { pid, nombre: cclean(ultimo.patients?.name || ''), ultimo, noLeidos }
    })
    .sort((a, b) => b.noLeidos - a.noLeidos || new Date(b.ultimo.created_at).getTime() - new Date(a.ultimo.created_at).getTime())
}

/** Igual a `updateCtrlCounts()` de index.html:5931-5937 (los dos contadores de las pestañas). */
export function contarConversacionesNoLeidas(msgs: PatientMessageRaw[]): number {
  return new Set(msgs.filter((x) => x.sender === 'paciente' && !x.read).map((x) => x.patient_id)).size
}

export function contarSolicitudesPendientes(sols: Array<{ status: string }>): number {
  return sols.filter((s) => s.status === 'pendiente').length
}

/** Una línea para el aviso de mensaje entrante: nombre y el comienzo del texto, cortado en palabra entera. */
export function textoAvisoMensaje(nombre: string | null | undefined, cuerpo: string | null | undefined, max = 70): string {
  const quien = nombre || 'un paciente'
  let t = (cuerpo || '').replace(/\s+/g, ' ').trim()
  if (t.length > max) {
    const corte = t.slice(0, max)
    const espacio = corte.lastIndexOf(' ')
    t = (espacio > max * 0.6 ? corte.slice(0, espacio) : corte).replace(/[\s.,;:]+$/, '') + '…'
  }
  return t ? `Mensaje nuevo de ${quien}: “${t}”` : `Mensaje nuevo de ${quien}`
}
