import { ageFromBirthdate, fmtDate } from '@redmedica/date-utils'
import { esc } from '../../core/esc'
import { CHARGE_CATS } from '../urgencia/constants'

/**
 * Hoja imprimible de una cuenta médica — igual a `printCuenta()` (hospitalización)
 * y `printCuentaER()` (urgencia) de index.html:10099-10170, que son la misma
 * hoja con distinto título y datos de ingreso. Resumen = un renglón por
 * categoría; detallada = un renglón por cargo.
 */
export interface CargoCuenta {
  id: string
  category: string | null
  description: string
  quantity: number
  amount: number
  unit_price?: number | null
  currency: string | null
  charged_at: string
  status?: string | null
}

export interface DatosHojaCuenta {
  titulo: 'Cuenta médica' | 'Cuenta de urgencia'
  organizacion: { name?: string; address?: string | null; phone?: string | null; rif?: string | null }
  paciente: { name: string; document: string | null; birthdate: string | null }
  /** Renglones extra bajo el paciente (ingreso, alta, previsión), ya como pares etiqueta/valor. */
  datosIngreso: Array<[string, string]>
  cargos: CargoCuenta[]
  detallada: boolean
  pie: string
}

export function nombreCategoriaCargo(k: string): string {
  return CHARGE_CATS[k] || k
}

export interface GrupoCuenta {
  categoria: string
  nombre: string
  cargos: CargoCuenta[]
  subtotal: number
}

/** Agrupa por categoría, en el orden en que aparecen. */
export function agruparCargos(cargos: CargoCuenta[]): GrupoCuenta[] {
  const m = new Map<string, CargoCuenta[]>()
  for (const c of cargos) {
    const k = c.category || 'otros'
    if (!m.has(k)) m.set(k, [])
    m.get(k)!.push(c)
  }
  return [...m.entries()].map(([categoria, lista]) => ({ categoria, nombre: nombreCategoriaCargo(categoria), cargos: lista, subtotal: lista.reduce((a, c) => a + (Number(c.amount) || 0), 0) }))
}

export function totalCargos(cargos: CargoCuenta[]): number {
  return cargos.reduce((a, c) => a + (Number(c.amount) || 0), 0)
}

export function cuentaHtml(d: DatosHojaCuenta): string {
  const o = d.organizacion
  const cur = d.cargos[0]?.currency || 'USD'
  const age = d.paciente.birthdate ? ageFromBirthdate(d.paciente.birthdate) + ' años' : '—'
  const meta = [o.address, o.phone ? 'Tel: ' + o.phone : null, o.rif ? 'RIF: ' + o.rif : null].filter(Boolean).map((x) => esc(x as string)).join(' · ')
  const cols = d.detallada ? 4 : 2
  let filas = ''
  for (const g of agruparCargos(d.cargos)) {
    filas += `<tr class="cta-cat-row"><td colspan="${cols}">${esc(g.nombre)}</td></tr>`
    if (d.detallada) {
      for (const c of g.cargos)
        filas += `<tr><td>${fmtDate(c.charged_at)}</td><td>${esc(c.description)}</td><td style="text-align:center">${c.quantity}</td><td style="text-align:right">${esc(cur)} ${(Number(c.amount) || 0).toFixed(2)}</td></tr>`
    } else {
      filas += `<tr><td>${g.cargos.length} ítem(s)</td><td style="text-align:right">${esc(cur)} ${g.subtotal.toFixed(2)}</td></tr>`
    }
    filas += `<tr class="cta-sub-row"><td colspan="${cols - 1}" style="text-align:right">Subtotal ${esc(g.nombre)}</td><td style="text-align:right"><b>${esc(cur)} ${g.subtotal.toFixed(2)}</b></td></tr>`
  }
  const cabecera = d.detallada
    ? '<tr><th>Fecha</th><th>Descripción</th><th style="text-align:center">Cant.</th><th style="text-align:right">Importe</th></tr>'
    : '<tr><th>Concepto</th><th style="text-align:right">Importe</th></tr>'
  return `<div class="rx-doc">
    <div class="rx-top"><div><div class="rx-clinic-name">${esc(o.name || 'Clínica')}</div>${meta ? `<div class="rx-clinic-meta">${meta}</div>` : ''}</div><div class="rx-kind">${d.titulo}${d.detallada ? ' (detalle)' : ' (resumen)'}<small>${fmtDate(new Date())}</small></div></div>
    <div class="rx-patient"><div><b>Paciente:</b> ${esc(d.paciente.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(d.paciente.document || '—')}</span><span><b>Edad:</b> ${age}</span></div>${d.datosIngreso.map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join('')}</div>
    <table class="cta-print"><thead>${cabecera}</thead><tbody>${filas || '<tr><td>Sin cargos</td></tr>'}</tbody>
    <tfoot><tr class="cta-total-row"><td colspan="${cols - 1}" style="text-align:right">TOTAL</td><td style="text-align:right">${esc(cur)} ${totalCargos(d.cargos).toFixed(2)}</td></tr></tfoot></table>
    <div style="margin-top:14px;font-size:11px;color:#666">${esc(d.pie)}</div>
  </div>`
}
