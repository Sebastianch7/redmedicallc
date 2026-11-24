import { describe, expect, it } from 'vitest'
import { textoAuditoria } from './textos'

describe('textoAuditoria()', () => {
  it('acciones con etiqueta propia', () => {
    expect(textoAuditoria({ action: 'abrir_historia', detail: null })).toEqual({ texto: 'Abrió historia clínica' })
  })
  it('acciones automáticas crear/modificar/borrar con la tabla en castellano', () => {
    expect(textoAuditoria({ action: 'crear_prescriptions', detail: null }).texto).toBe('Creó una receta')
    expect(textoAuditoria({ action: 'borrar_patients', detail: null }).texto).toBe('Eliminó la ficha del paciente')
  })
  it('modificar muestra los campos que cambiaron', () => {
    expect(textoAuditoria({ action: 'modificar_patients', detail: 'campos: phone, address' })).toEqual({ texto: 'Modificó la ficha del paciente', campos: 'phone, address' })
  })
  it('tabla desconocida: guiones bajos a espacios', () => {
    expect(textoAuditoria({ action: 'crear_tabla_nueva', detail: null }).texto).toBe('Creó tabla nueva')
  })
  it('sin etiqueta: usa el detalle (cambios de rol, accesos, etc.)', () => {
    expect(textoAuditoria({ action: 'cambiar_rol', detail: 'Ana: de medico a caja' }).texto).toBe('Ana: de medico a caja')
    expect(textoAuditoria({ action: null, detail: null }).texto).toBe('—')
  })
})
