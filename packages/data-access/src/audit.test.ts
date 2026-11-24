import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAuditLogger } from './audit'

function fakeSupabase() {
  return { rpc: vi.fn().mockResolvedValue({ data: null, error: null }) } as any
}

describe('createAuditLogger().recordReadAudit — dedup de 5 min (igual a auditarLectura, index.html:5339-5352)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('llama al RPC la primera vez', async () => {
    const sb = fakeSupabase()
    const { recordReadAudit } = createAuditLogger(sb)
    await recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')
    expect(sb.rpc).toHaveBeenCalledTimes(1)
    expect(sb.rpc).toHaveBeenCalledWith('record_audit', {
      p_action: 'ver_consulta',
      p_entity_type: 'consultation',
      p_entity_id: 'c1',
      p_patient_id: 'p1',
      p_detail: undefined,
    })
  })

  it('dentro de la ventana de 300000ms, no vuelve a llamar', async () => {
    const sb = fakeSupabase()
    const { recordReadAudit } = createAuditLogger(sb)
    await recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')
    vi.advanceTimersByTime(299_999)
    await recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')
    expect(sb.rpc).toHaveBeenCalledTimes(1)
  })

  it('justo al cumplirse los 300000ms, vuelve a llamar', async () => {
    const sb = fakeSupabase()
    const { recordReadAudit } = createAuditLogger(sb)
    await recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')
    vi.advanceTimersByTime(300_001)
    await recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')
    expect(sb.rpc).toHaveBeenCalledTimes(2)
  })

  it('distinta entidad no comparte dedup con la misma acción', async () => {
    const sb = fakeSupabase()
    const { recordReadAudit } = createAuditLogger(sb)
    await recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')
    await recordReadAudit('ver_consulta', 'consultation', 'c2', 'p1')
    expect(sb.rpc).toHaveBeenCalledTimes(2)
  })

  it('nunca lanza si el RPC falla (fail-open, igual que hoy)', async () => {
    const sb = { rpc: vi.fn().mockRejectedValue(new Error('network down')) } as any
    const { recordReadAudit, recordAudit } = createAuditLogger(sb)
    await expect(recordReadAudit('ver_consulta', 'consultation', 'c1', 'p1')).resolves.toBeUndefined()
    await expect(recordAudit('crear_consulta', 'consultation', 'c1', 'p1')).resolves.toBeUndefined()
  })

  it('un entity_id vacío se manda como sin entidad, no como uuid inválido', async () => {
    const sb = { rpc: vi.fn().mockResolvedValue({ data: null, error: null }) }
    const { recordAudit } = createAuditLogger(sb as never)
    await recordAudit('agendar_cita', 'appointment', '', 'p1', 'Agendó a X')
    expect(sb.rpc).toHaveBeenCalledWith('record_audit', expect.objectContaining({ p_entity_id: undefined, p_patient_id: 'p1' }))
  })
})
