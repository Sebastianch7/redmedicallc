import { createAuditLogger } from '@redmedica/data-access'
import { sb } from './supabase'

/**
 * Instancia única del logger de auditoría — igual a `audit()`/`auditarLectura()`
 * de index.html:6880/5340, unificadas en `createAuditLogger()` desde T0.11.
 * Primer uso real en `apps/staff` (T4.agendamiento.2).
 */
export const auditLogger = createAuditLogger(sb)
