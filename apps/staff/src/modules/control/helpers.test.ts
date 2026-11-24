import { describe, expect, it } from 'vitest'
import { agruparConversaciones, cclean, contarConversacionesNoLeidas, contarSolicitudesPendientes, ctrlDateTime, ctrlInitials, ctrlTime, textoAvisoMensaje } from './helpers'
import type { PatientMessageRaw } from './types'

describe('cclean', () => {
  it('saca el prefijo de dato de demostración con espacio', () => {
    expect(cclean('🔵 EJEMPLO - Juan Pérez')).toBe('Juan Pérez')
  })
  it('saca el prefijo sin espacio final', () => {
    expect(cclean('🔵 EJEMPLO -Juan Pérez')).toBe('Juan Pérez')
  })
  it('deja el nombre normal intacto', () => {
    expect(cclean('Juan Pérez')).toBe('Juan Pérez')
  })
  it('trata null/undefined como cadena vacía', () => {
    expect(cclean(null)).toBe('')
    expect(cclean(undefined)).toBe('')
  })
})

describe('ctrlInitials', () => {
  it('toma la primera letra de nombre y apellido', () => {
    expect(ctrlInitials('Juan Pérez')).toBe('JP')
  })
  it('limpia el prefijo de demo antes de sacar iniciales', () => {
    expect(ctrlInitials('🔵 EJEMPLO - Ana Gómez')).toBe('AG')
  })
  it('funciona con un solo nombre', () => {
    expect(ctrlInitials('Juan')).toBe('J')
  })
})

describe('ctrlTime', () => {
  const ahora = new Date('2026-09-07T12:00:00Z')
  it('muestra hora:minuto si es de hoy', () => {
    expect(ctrlTime('2026-09-07T09:00:00Z', ahora)).toMatch(/^\d{1,2}:\d{2}/)
  })
  it('muestra "Nd" si fue esta semana', () => {
    expect(ctrlTime('2026-09-04T09:00:00Z', ahora)).toBe('3d')
  })
  it('muestra dd/mm si fue hace más de una semana', () => {
    expect(ctrlTime('2026-08-01T09:00:00Z', ahora)).toMatch(/^\d{1,2}\/\d{1,2}$/)
  })
})

describe('ctrlDateTime', () => {
  it('formatea día-mes abreviado y hora:minuto', () => {
    expect(ctrlDateTime('2026-09-07T12:00:00Z')).toMatch(/^\d{2}-\w+\.?\s+\d{1,2}:\d{2}/)
  })
})

function msg(over: Partial<PatientMessageRaw>): PatientMessageRaw {
  return { id: 'm1', patient_id: 'p1', sender: 'paciente', body: 'hola', read: false, created_at: '2026-09-01T10:00:00Z', alcance: null, professional_id: null, patients: { name: 'Paciente Uno', document: '1' }, exam_results: null, ...over }
}

describe('agruparConversaciones', () => {
  it('agrupa mensajes por paciente y toma el último como resumen', () => {
    const r = agruparConversaciones([msg({ id: 'a', patient_id: 'p1', created_at: '2026-09-01T10:00:00Z', body: 'primero' }), msg({ id: 'b', patient_id: 'p1', created_at: '2026-09-01T12:00:00Z', body: 'segundo' })])
    expect(r).toHaveLength(1)
    expect(r[0].ultimo.body).toBe('segundo')
  })

  it('cuenta solo los mensajes del paciente sin leer como noLeidos', () => {
    const r = agruparConversaciones([msg({ patient_id: 'p1', sender: 'paciente', read: false }), msg({ patient_id: 'p1', sender: 'medico', read: true, id: 'm2' })])
    expect(r[0].noLeidos).toBe(1)
  })

  it('ordena primero por no-leídos, luego por fecha del último mensaje', () => {
    const r = agruparConversaciones([
      msg({ patient_id: 'p1', sender: 'medico', read: true, created_at: '2026-09-05T10:00:00Z', patients: { name: 'Sin pendientes', document: null } }),
      msg({ patient_id: 'p2', sender: 'paciente', read: false, created_at: '2026-09-01T10:00:00Z', patients: { name: 'Con pendiente', document: null } }),
    ])
    expect(r[0].pid).toBe('p2')
  })

  it('limpia el nombre del paciente con cclean', () => {
    const r = agruparConversaciones([msg({ patients: { name: '🔵 EJEMPLO - Test', document: null } })])
    expect(r[0].nombre).toBe('Test')
  })
})

describe('contarConversacionesNoLeidas', () => {
  it('cuenta pacientes distintos con al menos un mensaje sin leer', () => {
    const r = contarConversacionesNoLeidas([msg({ patient_id: 'p1', sender: 'paciente', read: false }), msg({ patient_id: 'p1', sender: 'paciente', read: false, id: 'm2' }), msg({ patient_id: 'p2', sender: 'medico', read: true, id: 'm3' })])
    expect(r).toBe(1)
  })
})

describe('contarSolicitudesPendientes', () => {
  it('cuenta solo las de estado pendiente', () => {
    expect(contarSolicitudesPendientes([{ status: 'pendiente' }, { status: 'resuelto' }, { status: 'pendiente' }])).toBe(2)
  })
})

describe('textoAvisoMensaje', () => {
  it('nombra al paciente y muestra el comienzo, cortado en palabra', () => {
    expect(textoAvisoMensaje('Ana Pérez', 'Doctor, me sigue doliendo la cabeza desde ayer a la tarde y no sé si tomar otra pastilla', 40)).toBe(
      'Mensaje nuevo de Ana Pérez: “Doctor, me sigue doliendo la cabeza…”'
    )
  })
  it('sin nombre ni texto', () => {
    expect(textoAvisoMensaje(null, '')).toBe('Mensaje nuevo de un paciente')
  })
})
