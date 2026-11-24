import { describe, expect, it } from 'vitest'
import { resolverAccesoConsentimiento, type ConsentimientoInstitucion } from './resolverAccesoConsentimiento'

function fila(overrides: Partial<ConsentimientoInstitucion>): ConsentimientoInstitucion {
  return {
    clinica: 'Clínica de prueba',
    link: 'link-1',
    firmado: false,
    institucion_habilitada: false,
    estado: 'esperando',
    ...overrides,
  }
}

/**
 * Tabla de verdad completa de `institucion_habilitada × firmado × estado` —
 * igual a portal.html:1614-1619. Confirma que cada condición domina a las
 * siguientes en el orden exacto documentado en `resolverAccesoConsentimiento`.
 */
describe('resolverAccesoConsentimiento — tabla de verdad', () => {
  const casos: Array<{
    nombre: string
    institucion_habilitada: boolean
    firmado: boolean
    estado: string
    esperado: { estado: string; etiqueta: string; puedeRetirar: boolean }
  }> = [
    {
      nombre: 'sin acuerdo, sin firma, vínculo no activo',
      institucion_habilitada: false,
      firmado: false,
      estado: 'esperando',
      esperado: { estado: 'sin_acuerdo', etiqueta: 'Institución sin acuerdo', puedeRetirar: false },
    },
    {
      nombre: 'sin acuerdo, sin firma, vínculo activo',
      institucion_habilitada: false,
      firmado: false,
      estado: 'activo',
      esperado: { estado: 'sin_acuerdo', etiqueta: 'Institución sin acuerdo', puedeRetirar: false },
    },
    {
      nombre: 'sin acuerdo, aunque ya haya firmado, vínculo no activo',
      institucion_habilitada: false,
      firmado: true,
      estado: 'esperando',
      esperado: { estado: 'sin_acuerdo', etiqueta: 'Institución sin acuerdo', puedeRetirar: false },
    },
    {
      nombre: 'sin acuerdo domina aunque haya firmado y el vínculo esté activo',
      institucion_habilitada: false,
      firmado: true,
      estado: 'activo',
      esperado: { estado: 'sin_acuerdo', etiqueta: 'Institución sin acuerdo', puedeRetirar: false },
    },
    {
      nombre: 'con acuerdo, sin firma, vínculo no activo',
      institucion_habilitada: true,
      firmado: false,
      estado: 'esperando',
      esperado: { estado: 'falta_firma', etiqueta: 'Falta tu firma', puedeRetirar: false },
    },
    {
      nombre: 'con acuerdo, sin firma, aunque el vínculo ya esté activo',
      institucion_habilitada: true,
      firmado: false,
      estado: 'activo',
      esperado: { estado: 'falta_firma', etiqueta: 'Falta tu firma', puedeRetirar: false },
    },
    {
      nombre: 'con acuerdo y firmado, pero el vínculo todavía no está activo',
      institucion_habilitada: true,
      firmado: true,
      estado: 'esperando',
      esperado: { estado: 'esperando', etiqueta: 'Esperando a la clínica', puedeRetirar: false },
    },
    {
      nombre: 'con acuerdo, firmado y vínculo activo — el único caso autorizado',
      institucion_habilitada: true,
      firmado: true,
      estado: 'activo',
      esperado: { estado: 'autorizado', etiqueta: 'Autorizado', puedeRetirar: true },
    },
  ]

  it.each(casos)('$nombre', ({ institucion_habilitada, firmado, estado, esperado }) => {
    const resultado = resolverAccesoConsentimiento(fila({ institucion_habilitada, firmado, estado }))
    expect(resultado).toEqual(esperado)
  })
})
