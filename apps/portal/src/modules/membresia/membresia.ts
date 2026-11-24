/** Estado de la membresía para mostrar: vigente hasta cuándo, cuántos días quedan, si conviene renovar. Puro. */

export interface PlanPaciente {
  codigo: string
  nombre: string
  descripcion: string
  precio: number
  moneda: string
  dias: number
}

export interface PeriodoPlan {
  plan: string
  desde: string
  hasta: string | null
}

/** Días antes del vencimiento en que se avisa y se ofrece renovar (el mismo aviso de 7 días que manda la base). */
export const DIAS_AVISO = 7

export interface Vigencia {
  activa: boolean
  hasta: string | null
  quedan: number | null
  renovar: boolean
  /** Si no está vigente pero tuvo: cuándo venció (para el aviso "venció el …"). */
  vencio: string | null
}

export function vigencia(periodos: PeriodoPlan[], hoy: Date = new Date()): Vigencia {
  const h = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const actuales = periodos.filter((p) => p.desde <= iso(h) && (!p.hasta || p.hasta >= iso(h)))
  if (!actuales.length) {
    const vencio = periodos.filter((p) => p.hasta && p.hasta < iso(h)).map((p) => p.hasta as string).sort().pop() || null
    return { activa: false, hasta: null, quedan: null, renovar: false, vencio }
  }
  if (actuales.some((p) => !p.hasta)) return { activa: true, hasta: null, quedan: null, renovar: false, vencio: null }
  // Si hay períodos encadenados (ya renovó), vale el último vencimiento.
  const hasta = periodos.filter((p) => p.hasta && p.hasta >= iso(h)).map((p) => p.hasta as string).sort().pop() as string
  const quedan = Math.round((new Date(hasta + 'T00:00:00').getTime() - h.getTime()) / 86400000)
  return { activa: true, hasta, quedan, renovar: quedan <= DIAS_AVISO, vencio: null }
}
