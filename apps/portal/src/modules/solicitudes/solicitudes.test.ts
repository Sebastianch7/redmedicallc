import { describe, expect, it } from 'vitest'
import { esAbierta, estadoSolicitud, nombreTipo, queSigue } from './solicitudes'

describe('solicitudes', () => {
  it('nombra cada tipo y no deja un código a la vista', () => {
    expect(nombreTipo('cita_seguimiento')).toBe('Cita de seguimiento')
    expect(nombreTipo('algo_nuevo')).toBe('Solicitud')
  })
  it('traduce el estado con su color', () => {
    expect(estadoSolicitud('pendiente')).toEqual({ texto: 'Esperando a la clínica', clase: 'esp' })
    expect(estadoSolicitud('resuelto').clase).toBe('ok')
    expect(estadoSolicitud('rechazado').clase).toBe('no')
  })
  it('abiertas: pendiente y en curso', () => {
    expect(esAbierta({ estado: 'en_proceso' })).toBe(true)
    expect(esAbierta({ estado: 'resuelto' })).toBe(false)
  })
  it('dice qué sigue solo mientras está abierta', () => {
    expect(queSigue({ tipo: 'control', estado: 'pendiente' })).toMatch(/hora/)
    expect(queSigue({ tipo: 'historial', estado: 'en_proceso' })).toMatch(/Mi historia completa/)
    expect(queSigue({ tipo: 'control', estado: 'resuelto' })).toBeNull()
  })
})
