import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from './supabase'

export interface EventoHistoria {
  tipo: string
  titulo?: string
  cuando: string
  clinica: string
  ciudad?: string
  quien?: string
  detalle?: string
  especialidad?: string
}

export interface ClinicaFirmada {
  clinica: string
  ciudad?: string
  historial_completo?: boolean
  firmado: string
  alcance?: 'historia_y_examenes' | 'solo_examenes' | 'solo_identificacion' | string
}

export interface PendienteFirma {
  clinica: string
  ciudad?: string
  motivo: string
}

export interface HistoriaUnificada {
  ok?: boolean
  error?: string
  eventos?: EventoHistoria[]
  clinicas?: ClinicaFirmada[]
  pendientes?: PendienteFirma[]
  alergias?: (string | null)[]
}

/** Igual a `H_ICONO`/`H_NOMBRE` de portal.html:1369-1373. */
export const H_ICONO: Record<string, string> = {
  consulta: 'red',
  resultado: 'lab',
  receta: 'receta',
  urgencia: 'urgencia',
  hospitalizacion: 'cama',
  certificado: 'documento',
}
export const H_NOMBRE: Record<string, string> = {
  consulta: 'Consulta',
  telemedicina: 'Videollamada',
  resultado: 'Resultado',
  receta: 'Receta',
  urgencia: 'Urgencias',
  hospitalizacion: 'Hospitalización',
  certificado: 'Certificado',
}

/** Igual a `ALC` de portal.html:1390-1391 (alcance del consentimiento firmado). */
export const ALCANCE: Record<string, string> = {
  historia_y_examenes: 'Historia y exámenes',
  solo_examenes: 'Solo exámenes',
  solo_identificacion: 'Solo identificación',
}

const historia = ref<HistoriaUnificada | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)

/**
 * Historia unificada de todas las clínicas — igual a `cargarHistoria()`/
 * `window.__historia` de portal.html:1383-1432. Un solo cache compartido
 * (mismo criterio que `E` en `core/estado.ts`): lo usa tanto la vista
 * Historia (que siempre refresca al entrar) como el selector de descarga
 * (que reusa el cache si ya está, y solo pide si hace falta).
 */
export function useHistoriaUnificada() {
  /** Siempre pide de nuevo — para cuando se entra a la vista Historia. */
  async function cargar(): Promise<void> {
    cargando.value = true
    error.value = null
    const r = await resolve<HistoriaUnificada>(sb.rpc('portal_historia_unificada'))
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    if (r.data.ok === false) {
      error.value = r.data.error || 'No se pudo cargar.'
      return
    }
    historia.value = r.data
  }

  /** Reusa el cache si ya existe — para el selector de descarga. */
  async function obtenerOCargar(): Promise<HistoriaUnificada | null> {
    if (!historia.value) await cargar()
    return historia.value
  }

  return { historia, cargando, error, cargar, obtenerOCargar }
}
