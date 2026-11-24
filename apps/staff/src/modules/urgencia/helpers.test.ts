import { describe, expect, it } from 'vitest'
import { decidirRevisionReceta, diasInstalado, dosisPediatricaTexto, edadEnMeses, escalasVigentes, estadoValor, rangoTexto, resumenAlertaReceta } from './helpers'
import type { NursingScale, ResultadoRxValidar, RxValidarResponse } from './types'

/**
 * `decidirRevisionReceta()` — igual a la rama de decisión de `rxRevisar()`
 * (index.html:5579-5588). **Riesgo alto** (`PLAN_MIGRACION.md` §5): estos
 * tests son la garantía de que `rx_validar` fallando nunca frena la emisión
 * de una receta — fail-open a propósito, no un descuido.
 */
describe('decidirRevisionReceta — fail-open de rx_validar', () => {
  it('si el RPC falló, deja proceder (nunca bloquea) — el caso central de T4.urg.5', () => {
    const resultado: ResultadoRxValidar = { fallo: true, data: null }
    expect(decidirRevisionReceta(resultado)).toEqual({ accion: 'proceder', fallo: true })
  })

  it('si el RPC respondió pero `ok:false`, también deja proceder', () => {
    const resultado: ResultadoRxValidar = { fallo: false, data: { ok: false } }
    expect(decidirRevisionReceta(resultado)).toEqual({ accion: 'proceder', fallo: false })
  })

  it('si no hay alertas, deja proceder', () => {
    const resultado: ResultadoRxValidar = { fallo: false, data: { ok: true, hay_alertas: false } }
    expect(decidirRevisionReceta(resultado)).toEqual({ accion: 'proceder', fallo: false })
  })

  it('con alertas pero sin alergia ni interacción grave, pregunta sin marcar "grave"', () => {
    const alerta: RxValidarResponse = { ok: true, hay_alertas: true, duplicados: ['Paracetamol'] }
    const resultado: ResultadoRxValidar = { fallo: false, data: alerta }
    expect(decidirRevisionReceta(resultado)).toEqual({ accion: 'preguntar', alerta, grave: false })
  })

  it('con una alergia declarada, pregunta y marca "grave"', () => {
    const alerta: RxValidarResponse = { ok: true, hay_alertas: true, alergias: [{ medicamento: 'Penicilina', motivo: 'Alergia declarada en la ficha' }] }
    const resultado: ResultadoRxValidar = { fallo: false, data: alerta }
    const d = decidirRevisionReceta(resultado)
    expect(d.accion).toBe('preguntar')
    expect(d.accion === 'preguntar' && d.grave).toBe(true)
  })

  it('con una interacción de severidad "grave", marca "grave" aunque no haya alergias', () => {
    const alerta: RxValidarResponse = { ok: true, hay_alertas: true, interacciones: [{ a: 'Warfarina', b: 'Aspirina', severidad: 'grave', efecto: 'Sangrado' }] }
    const resultado: ResultadoRxValidar = { fallo: false, data: alerta }
    const d = decidirRevisionReceta(resultado)
    expect(d.accion === 'preguntar' && d.grave).toBe(true)
  })

  it('con una interacción "leve" nada más, no marca "grave"', () => {
    const alerta: RxValidarResponse = { ok: true, hay_alertas: true, interacciones: [{ a: 'A', b: 'B', severidad: 'leve', efecto: 'x' }] }
    const resultado: ResultadoRxValidar = { fallo: false, data: alerta }
    const d = decidirRevisionReceta(resultado)
    expect(d.accion === 'preguntar' && d.grave).toBe(false)
  })
})

describe('resumenAlertaReceta — igual al armado de _rxCtx.resumen (index.html:5635-5639)', () => {
  it('combina alergias, interacciones y duplicados en un solo resumen', () => {
    const alerta: RxValidarResponse = {
      alergias: [{ medicamento: 'Penicilina', motivo: 'x' }],
      interacciones: [{ a: 'Warfarina', b: 'Aspirina', severidad: 'grave', efecto: 'Sangrado' }],
      duplicados: ['Paracetamol'],
    }
    expect(resumenAlertaReceta(alerta)).toBe('alergia: Penicilina | interaccion: Warfarina+Aspirina (grave) | repetido: Paracetamol')
  })

  it('recorta a 900 caracteres', () => {
    const alerta: RxValidarResponse = { alergias: Array.from({ length: 50 }, (_, i) => ({ medicamento: 'Medicamento-' + i, motivo: 'x' })) }
    expect(resumenAlertaReceta(alerta).length).toBeLessThanOrEqual(900)
  })

  it('sin nada que reportar, devuelve vacío', () => {
    expect(resumenAlertaReceta({})).toBe('')
  })
})

describe('escalasVigentes — igual al `latest` de loadScales() (index.html:7679-7680)', () => {
  function escala(scale: 'downton' | 'braden', score: number, measuredAt: string): NursingScale {
    return { id: measuredAt + scale, scale, score, risk_level: 'x', measured_at: measuredAt, detail: null }
  }

  it('con varias filas de la misma escala, se queda con la primera (la más reciente, ya vienen ordenadas desc)', () => {
    const filas = [escala('downton', 5, '2026-09-02'), escala('downton', 2, '2026-09-01')]
    expect(escalasVigentes(filas).downton?.score).toBe(5)
  })

  it('sin filas de una escala, no aparece en el resultado', () => {
    expect(escalasVigentes([]).braden).toBeUndefined()
  })

  it('con downton y braden mezclados, separa cada uno', () => {
    const filas = [escala('downton', 4, '2026-09-02'), escala('braden', 18, '2026-09-02')]
    const v = escalasVigentes(filas)
    expect(v.downton?.score).toBe(4)
    expect(v.braden?.score).toBe(18)
  })
})

describe('diasInstalado — igual a `days` de loadCatheters() (index.html:7719)', () => {
  it('sin fecha de instalación, devuelve null', () => {
    expect(diasInstalado(null, new Date('2026-09-06'))).toBeNull()
  })

  it('calcula días completos transcurridos, redondeando hacia abajo', () => {
    expect(diasInstalado('2026-09-01T00:00:00.000Z', new Date('2026-09-06T12:00:00.000Z'))).toBe(5)
  })

  it('nunca da negativo (instalado "en el futuro" por reloj desincronizado)', () => {
    expect(diasInstalado('2026-09-10T00:00:00.000Z', new Date('2026-09-06T00:00:00.000Z'))).toBe(0)
  })
})

describe('ayudas de receta', () => {
  it('edadEnMeses: meses cumplidos', () => {
    const hoy = new Date(2026, 9, 5)
    expect(edadEnMeses('2026-01-05', hoy)).toBe(9)
    expect(edadEnMeses('2026-01-06', hoy)).toBe(8)
    expect(edadEnMeses('2016-10-05', hoy)).toBe(120)
    expect(edadEnMeses(null, hoy)).toBeNull()
  })
  it('dosisPediatricaTexto: rango por toma, intervalo y vía', () => {
    expect(dosisPediatricaTexto({ por_toma_min: 150, por_toma_max: 225, tomas_dia: 4, via: 'VO' })).toBe('150–225 mg c/6h (VO)')
    expect(dosisPediatricaTexto({ por_toma_min: 10, por_toma_max: 15, tomas_dia: 3 })).toBe('10–15 mg c/8h')
  })
})

describe('estadoValor()', () => {
  it('bajo, normal y alto con coma o punto', () => {
    expect(estadoValor('11,0', 12, 15.5)).toBe('bajo')
    expect(estadoValor('13.2', 12, 15.5)).toBe('normal')
    expect(estadoValor('16', 12, 15.5)).toBe('alto')
  })
  it('rango de un solo lado', () => {
    expect(estadoValor('210', null, 199)).toBe('alto')
    expect(estadoValor('35', 40, null)).toBe('bajo')
  })
  it('texto y sin rango', () => {
    expect(estadoValor('Positivo', 1, 2)).toBe('no_numerico')
    expect(estadoValor('3', null, null)).toBe('sin_rango')
  })
})

describe('rangoTexto()', () => {
  it('arma el texto según los límites', () => {
    expect(rangoTexto(70, 99)).toBe('70 – 99')
    expect(rangoTexto(null, 199)).toBe('≤ 199')
    expect(rangoTexto(40, null)).toBe('≥ 40')
    expect(rangoTexto(null, null)).toBe('')
  })
})
