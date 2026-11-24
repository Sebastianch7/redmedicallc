import { ref } from 'vue'
import { auditLogger } from '../../../core/audit'
import { cargarHistoriaPaciente } from '../api'
import type { HistoriaPaciente } from '../types'

const historia = ref<HistoriaPaciente | null>(null)
const cargando = ref(false)

/**
 * "Historia clínica" (T4.pac.2) — igual a `renderHistoria()` de
 * index.html:4826-4852.
 *
 * **Inconsistencia real del original, preservada tal cual:** esta pantalla
 * audita con `audit()` (index.html:4827), **sin** el dedup de 5 minutos —
 * cada apertura de la historia agrega una fila nueva a `audit_log`, a
 * diferencia de `openConsultation()` que sí usa `auditarLectura()` con
 * dedup (T4.pac.4, ver `useConsulta.ts`). No se "corrige" acá: se replica
 * la diferencia real entre ambas pantallas usando `recordAudit()` (sin
 * dedup) en vez de `recordReadAudit()` (con dedup) — ambas ya existen en
 * `packages/data-access` desde T0.11.
 */
export function useHistoriaPaciente() {
  /** Igual a `audit('abrir_historia','patient',p.id,p.id,'Abrió la historia clínica de '+(p.name||''))`, index.html:4827. */
  async function cargar(patientId: string, patientName?: string): Promise<void> {
    void auditLogger.recordAudit('abrir_historia', 'patient', patientId, patientId, 'Abrió la historia clínica de ' + (patientName || ''))
    cargando.value = true
    try {
      historia.value = await cargarHistoriaPaciente(patientId)
    } finally {
      cargando.value = false
    }
  }

  return { historia, cargando, cargar }
}
