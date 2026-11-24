import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Unifica `audit()` (index.html:6880) y `auditarLectura()` (index.html:5340,
 * dedup de 5 min) en una sola implementación en vez de dos copias casi
 * idénticas. Mismo fail-open intencional ("la auditoría nunca puede frenar
 * la atención") y misma ventana de deduplicación exacta.
 */
export function createAuditLogger(sb: SupabaseClient) {
  const recentReads = new Map<string, number>()

  async function recordAudit(
    action: string,
    entityType: string,
    entityId: string,
    patientId: string | null,
    detail?: unknown
  ): Promise<void> {
    try {
      await sb.rpc('record_audit', {
        p_action: action,
        p_entity_type: entityType,
        // '' = sin entidad (index.html pasaba null): un uuid vacío hace fallar la llamada y se pierde la fila
        p_entity_id: entityId || undefined,
        p_patient_id: patientId,
        p_detail: detail,
      })
    } catch {
      // la auditoría nunca puede frenar la atención — igual que hoy
    }
  }

  /** Igual a auditarLectura: mismo dedup de 300000ms por `accion|entidad`. */
  async function recordReadAudit(
    action: string,
    entityType: string,
    entityId: string,
    patientId: string | null,
    detail?: unknown
  ): Promise<void> {
    const key = `${action}|${entityId || patientId || ''}`
    const now = Date.now()
    if ((recentReads.get(key) || 0) > now - 300_000) return
    recentReads.set(key, now)
    await recordAudit(action, entityType, entityId, patientId, detail)
  }

  return { recordAudit, recordReadAudit }
}
