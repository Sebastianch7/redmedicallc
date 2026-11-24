import { describe, expect, it } from 'vitest'
import { ALLOWED_ST, ST_SIGUIENTE, ST_SOLO_CLINICO, STATUS } from './constants'
import type { EstadoCita } from './types'

/**
 * Tabla de transiciones de `ST_SIGUIENTE` — igual a index.html:1728-1736. La
 * tira de estados (`TiraEstados.vue`) solo ofrece los botones que salen de
 * acá, así que esta tabla ES la máquina de estados: si algo cambia acá sin
 * querer, un paciente podría saltarse un paso (o quedar sin forma de
 * avanzar) sin que ningún test lo note.
 */
describe('ST_SIGUIENTE — tabla de transiciones válidas', () => {
  it('solo tiene entradas para estados reales (ALLOWED_ST)', () => {
    for (const desde of Object.keys(ST_SIGUIENTE)) {
      expect(ALLOWED_ST).toContain(desde as EstadoCita)
    }
  })

  it('cada destino listado es también un estado real', () => {
    for (const destinos of Object.values(ST_SIGUIENTE)) {
      for (const destino of destinos) {
        expect(ALLOWED_ST).toContain(destino)
      }
    }
  })

  it('cada destino tiene una entrada en STATUS (para poder mostrar el botón)', () => {
    for (const destinos of Object.values(ST_SIGUIENTE)) {
      for (const destino of destinos) {
        expect(STATUS[destino]).toBeDefined()
      }
    }
  })

  it.each<[EstadoCita, EstadoCita[]]>([
    ['agendada', ['confirmada', 'en_sala', 'no_asistio', 'anulada']],
    ['confirmada', ['en_sala', 'no_asistio', 'anulada']],
    ['en_sala', ['en_atencion', 'no_asistio', 'anulada']],
    ['en_atencion', ['atendida']],
    ['atendida', []],
    ['no_asistio', ['agendada']],
    ['anulada', []],
  ])('desde "%s" se puede pasar exactamente a %j', (desde, esperado) => {
    expect(ST_SIGUIENTE[desde]).toEqual(esperado)
  })

  it('"atendida" y "anulada" son terminales — de ahí no se sale', () => {
    expect(ST_SIGUIENTE.atendida).toHaveLength(0)
    expect(ST_SIGUIENTE.anulada).toHaveLength(0)
  })

  it.each<[EstadoCita, EstadoCita]>([
    // Nada salta directo a "atendida" sin pasar por "en_atencion" (excepto en_atencion mismo).
    ['agendada', 'atendida'],
    ['confirmada', 'atendida'],
    ['en_sala', 'atendida'],
    // Nada entra a "en_atencion" sin haber pasado por sala (no hay atajo desde "agendada"/"confirmada").
    ['agendada', 'en_atencion'],
    ['confirmada', 'en_atencion'],
    // Una cita ya cerrada no reabre ni cambia de estado.
    ['atendida', 'agendada'],
    ['atendida', 'anulada'],
    ['anulada', 'agendada'],
    ['anulada', 'confirmada'],
    // "no_asistio" solo vuelve al principio, no salta a mitad de camino.
    ['no_asistio', 'en_sala'],
    ['no_asistio', 'atendida'],
    ['no_asistio', 'anulada'],
  ])('desde "%s" NO se puede pasar a "%s"', (desde, hasta) => {
    expect(ST_SIGUIENTE[desde]).not.toContain(hasta)
  })

  it('ningún estado se lista a sí mismo como próximo paso', () => {
    for (const [desde, destinos] of Object.entries(ST_SIGUIENTE)) {
      expect(destinos).not.toContain(desde)
    }
  })
})

/**
 * `ST_SOLO_CLINICO` (index.html:3183, portado a `esClinicoUI()`/`TiraEstados.vue`)
 * es la otra mitad de la máquina: qué transiciones, aunque válidas en la
 * tabla de arriba, además requieren rol clínico. Ambas constantes tienen que
 * seguir de acuerdo entre sí.
 */
describe('ST_SOLO_CLINICO — transiciones exclusivas del rol clínico', () => {
  it('es exactamente en_atencion/atendida — la exclusividad clínica de "en atención"', () => {
    expect(ST_SOLO_CLINICO).toEqual(['en_atencion', 'atendida'])
  })

  it('todo estado de ST_SOLO_CLINICO aparece como destino posible en alguna transición', () => {
    const todosLosDestinos = Object.values(ST_SIGUIENTE).flat()
    for (const clinico of ST_SOLO_CLINICO) {
      expect(todosLosDestinos).toContain(clinico)
    }
  })
})
