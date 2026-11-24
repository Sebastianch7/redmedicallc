import { computed, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'

export interface Acceso {
  que: string
  cuando: string
  quien: string
  rol?: string
  clinica: string
  ciudad?: string
  detalle?: string
}

interface AccesosResponse {
  ok?: boolean
  error?: string
  total?: number
  dias?: number
  personas?: number
  accesos?: Acceso[]
}

/** Igual a `A_ICONO` de portal.html:1650-1658 (15 tipos de evento). */
export const A_ICONO: Record<string, string> = {
  'Abrio tu historia': 'ojo',
  'Registro una consulta': 'red',
  'Te emitio una receta': 'receta',
  'Te pidio o cargo un examen': 'lab',
  'Escribio en tu historia': 'editar',
  'Te indico un medicamento': 'medicamento',
  'Te tomo signos vitales': 'signos',
  'Te emitio un certificado': 'documento',
  'Te agendo una cita': 'agenda',
  'Modifico un registro tuyo': 'editar',
  'Elimino un registro tuyo': 'papelera',
  'Actualizo el estado de tu cita': 'agenda',
  'Registro tu consentimiento firmado': 'firma',
  'Registro que retiraste tu permiso': 'prohibido',
  'Decidio sobre tu acceso a la app': 'llave',
}

/** Ícono de un evento. Sin tildes ni mayúsculas para comparar: la base devuelve el texto con tildes desde 2026-10-06. */
export function iconoAcceso(que: string): string {
  const clave = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const k = clave(que)
  const hit = Object.keys(A_ICONO).find((x) => clave(x) === k)
  return hit ? A_ICONO[hit] : 'documento'
}

/**
 * Quién vio mi información — igual a `cargarAccesos()` de portal.html:1660-1699.
 * La auditoría ya existía del lado de la clínica; esto es la misma auditoría,
 * de solo lectura, expuesta al paciente.
 */
export function useMisAccesos() {
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const total = ref(0)
  const dias = ref(180)
  const personas = ref(0)
  const accesos = ref<Acceso[]>([])

  async function cargar(rango = 180): Promise<void> {
    cargando.value = true
    error.value = null
    const r = await resolve<AccesosResponse>(sb.rpc('portal_mis_accesos', { p_dias: rango }))
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    if (r.data.ok === false) {
      error.value = r.data.error || 'No se pudo cargar.'
      return
    }
    total.value = r.data.total || 0
    dias.value = r.data.dias || rango
    personas.value = r.data.personas || 0
    accesos.value = r.data.accesos || []
  }

  /** Agrupados por día — igual a `porDia` de portal.html:1671-1673, más nuevo primero. */
  const porDia = computed(() => {
    const grupos: Record<string, Acceso[]> = {}
    for (const a of accesos.value) {
      const d = (a.cuando || '').slice(0, 10)
      ;(grupos[d] ||= []).push(a)
    }
    return grupos
  })
  const dias_ordenados = computed(() => Object.keys(porDia.value).sort().reverse())

  return { cargando, error, total, dias, personas, accesos, porDia, dias_ordenados, cargar }
}
