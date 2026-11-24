import { describe, expect, it } from 'vitest'
import { coloresMarca, contraste, enlaceClinica, slugDesdeNombre, slugDesdeUbicacion, slugValido } from './marca'

const u = (url: string) => {
  const x = new URL(url)
  return { hostname: x.hostname, pathname: x.pathname, search: x.search }
}

describe('slugDesdeUbicacion()', () => {
  it('ruta /c/<slug>', () => {
    expect(slugDesdeUbicacion(u('https://portal.ejemplo.com/c/centro-x'))).toBe('centro-x')
    expect(slugDesdeUbicacion(u('http://localhost:8082/c/Centro-X/'))).toBe('centro-x')
  })
  it('parámetro ?clinica=', () => {
    expect(slugDesdeUbicacion(u('http://localhost:8082/?clinica=centro-x'))).toBe('centro-x')
  })
  it('subdominio, solo con dominio base', () => {
    expect(slugDesdeUbicacion(u('https://centro-x.redmedica.cl/'), 'redmedica.cl')).toBe('centro-x')
    expect(slugDesdeUbicacion(u('https://centro-x.redmedica.cl/'))).toBeNull()
    expect(slugDesdeUbicacion(u('https://www.redmedica.cl/'), 'redmedica.cl')).toBeNull()
    expect(slugDesdeUbicacion(u('https://a.b.redmedica.cl/'), 'redmedica.cl')).toBeNull()
  })
  it('la ruta manda sobre el subdominio; sin nada es null', () => {
    expect(slugDesdeUbicacion(u('https://otro.redmedica.cl/c/centro-x'), 'redmedica.cl')).toBe('centro-x')
    expect(slugDesdeUbicacion(u('http://localhost:8082/'))).toBeNull()
    expect(slugDesdeUbicacion(u('http://localhost:8082/?clinica=<script>'))).toBeNull()
  })
})

describe('slugs', () => {
  it('desde el nombre, sin tildes ni símbolos', () => {
    expect(slugDesdeNombre('Centro Médico San José')).toBe('centro-medico-san-jose')
    expect(slugDesdeNombre('  DEMO - Policlínica ñandú!! ')).toBe('demo-policlinica-nandu')
  })
  it('válidos e inválidos', () => {
    expect(slugValido('centro-x')).toBe(true)
    expect(slugValido('ab')).toBe(false)
    expect(slugValido('centro--x')).toBe(false)
    expect(slugValido('-centro')).toBe(false)
    expect(slugValido('www')).toBe(false)
  })
  it('enlace propio', () => {
    expect(enlaceClinica('https://portal.ejemplo.com/', 'centro-x')).toBe('https://portal.ejemplo.com/c/centro-x')
    expect(enlaceClinica('https://ejemplo.com/portal.html', 'centro-x')).toBe('https://ejemplo.com/portal.html?clinica=centro-x')
  })
})

describe('coloresMarca()', () => {
  it('un color oscuro queda igual y deja leer texto blanco', () => {
    const c = coloresMarca('#0f4d3d')!
    expect(c.principal).toBe('#0f4d3d')
    expect(contraste(c.principal, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
  it('un color claro se oscurece hasta tener contraste', () => {
    const c = coloresMarca('#ffd400')!
    expect(c.principal).not.toBe('#ffd400')
    expect(contraste(c.principal, '#ffffff')).toBeGreaterThanOrEqual(4.5)
  })
  it('inválido es null', () => {
    expect(coloresMarca('rojo')).toBeNull()
    expect(coloresMarca(null)).toBeNull()
  })
})
