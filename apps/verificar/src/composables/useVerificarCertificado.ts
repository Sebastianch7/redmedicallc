import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../core/supabase'

export type EstadoResultado = 'ok' | 'mal' | 'aviso'

export interface FilaResultado {
  label: string
  valor: string | number
}

export interface ResultadoVerificacion {
  estado: EstadoResultado
  titulo: string
  filas: FilaResultado[]
  aviso?: string | null
}

/**
 * Forma de la respuesta de `certificado_verificar` tal como la consume
 * verificar.html:106-127 — a propósito NO incluye ningún campo de
 * diagnóstico: la regla "nunca mostrar diagnóstico" se cumple porque ese
 * dato nunca se pide ni se referencia acá, no porque se oculte después de
 * recibirlo.
 */
interface CertificadoVerificarResponse {
  ok?: boolean
  error?: string
  existe?: boolean
  mensaje?: string
  folio?: string
  clinica?: string
  firmado_por?: string
  emitido_el?: string
  paciente?: string
  dias_de_reposo?: number | null
  vigente?: boolean
  sin_alterar?: boolean
  anulado_motivo?: string | null
  aviso?: string | null
}

/** Igual a verificar.html:97-133. */
export function useVerificarCertificado() {
  const cargando = ref(false)
  const resultado = ref<ResultadoVerificacion | null>(null)

  async function verificar(folio: string, codigo: string): Promise<void> {
    cargando.value = true
    try {
      const r = await resolve<CertificadoVerificarResponse>(
        sb.rpc('certificado_verificar', { p_folio: folio, p_codigo: codigo })
      )

      if (!r.ok) {
        resultado.value = {
          estado: 'mal',
          titulo: 'No pudimos verificarlo',
          filas: [],
          aviso: r.error.message || 'Probá de nuevo en un momento.',
        }
        return
      }

      const data = r.data
      if (!data || data.ok === false) {
        resultado.value = {
          estado: 'mal',
          titulo: 'No pudimos verificarlo',
          filas: [],
          aviso: data?.error || 'Probá de nuevo en un momento.',
        }
      } else if (!data.existe) {
        resultado.value = {
          estado: 'mal',
          titulo: 'No encontramos ese certificado',
          filas: [],
          aviso: data.mensaje,
        }
      } else {
        const filas: FilaResultado[] = [
          { label: 'Folio', valor: data.folio ?? '' },
          { label: 'Institución', valor: data.clinica ?? '' },
          { label: 'Firmado por', valor: data.firmado_por ?? '' },
          { label: 'Emitido el', valor: data.emitido_el ?? '' },
          { label: 'Paciente', valor: data.paciente ?? '' },
        ]
        if (data.dias_de_reposo != null) filas.push({ label: 'Días de reposo', valor: data.dias_de_reposo })
        filas.push({ label: 'Estado', valor: data.vigente ? 'Vigente' : 'ANULADO' })
        if (data.anulado_motivo) filas.push({ label: 'Motivo de la anulación', valor: data.anulado_motivo })

        const estado: EstadoResultado = !data.vigente ? 'mal' : data.sin_alterar ? 'ok' : 'aviso'
        const titulo = !data.vigente
          ? 'Certificado anulado'
          : data.sin_alterar
            ? 'Certificado auténtico'
            : 'Revisar con la institución'
        resultado.value = { estado, titulo, filas, aviso: data.aviso }
      }
    } catch {
      resultado.value = {
        estado: 'mal',
        titulo: 'No pudimos verificarlo',
        filas: [],
        aviso: 'Revisá tu conexión e intentá de nuevo.',
      }
    } finally {
      cargando.value = false
    }
  }

  return { cargando, resultado, verificar }
}
