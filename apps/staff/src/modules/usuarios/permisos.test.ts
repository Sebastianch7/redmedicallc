import { describe, expect, it } from 'vitest'
import { agruparCatalogo, daControlTotal, diferencias, type PermisoCatalogo } from './permisos'

const cat: PermisoCatalogo[] = [
  { clave: 'recetar', grupo: 'datos', nombre: 'Emitir recetas y certificados', descripcion: '', orden: 40 },
  { clave: 'agenda', grupo: 'pantalla', nombre: 'Pantalla: Agenda', descripcion: '', orden: 1 },
  { clave: 'adm_inicio', grupo: 'administracion', nombre: 'Administración: Inicio', descripcion: '', orden: 12 },
  { clave: 'urgencia', grupo: 'pantalla', nombre: 'Pantalla: Urgencias', descripcion: '', orden: 3 },
]

describe('agruparCatalogo()', () => {
  it('agrupa en pantallas, administración y datos, en orden', () => {
    const g = agruparCatalogo(cat)
    expect(g.map((x) => x.grupo)).toEqual(['pantalla', 'administracion', 'datos'])
    expect(g[0].permisos.map((p) => p.clave)).toEqual(['agenda', 'urgencia'])
  })
  it('filtra por texto y oculta grupos vacíos', () => {
    const g = agruparCatalogo(cat, 'receta')
    expect(g.map((x) => x.grupo)).toEqual(['datos'])
  })
})

describe('roles', () => {
  it('daControlTotal: solo si tiene gestionar personal y roles', () => {
    expect(daControlTotal({ permisos: ['agenda', 'usuarios_gestionar'] })).toBe(true)
    expect(daControlTotal({ permisos: ['agenda'] })).toBe(false)
    expect(daControlTotal(undefined)).toBe(false)
  })
  it('diferencias: agregados y quitados', () => {
    expect(diferencias(['a', 'b'], ['b', 'c'])).toEqual({ agregados: ['c'], quitados: ['a'] })
  })
})
