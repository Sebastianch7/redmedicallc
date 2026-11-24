import { ageFromBirthdate, fmtDate } from '@redmedica/date-utils'
import { esc } from '../../core/esc'
import { titleCase } from '../../core/titleCase'
import type { OrganizationInfo } from '../../core/estado'
import type { DatosImpresionEpicrisis } from './types'

/** Igual a `row()` de `printEpicrisis()` (index.html:8750). */
function fila(label: string, valor: string | null | undefined): string {
  return valor ? `<div style="margin:6px 0"><b>${label}:</b> ${esc(valor)}</div>` : ''
}

/** Igual a `printEpicrisis()` de index.html:8745-8777. */
export function epicrisisHtml(datos: DatosImpresionEpicrisis, org: OrganizationInfo, userName: string): string {
  const pat = datos.patients
  const prof = datos.professionals
  const ed = datos.epicrisis_data || {}
  const age = pat?.birthdate ? ageFromBirthdate(pat.birthdate) + ' años' : '—'
  const meta = [org.address, org.rif ? 'RIF: ' + org.rif : null].filter(Boolean)

  return `<div class="rx-doc">
    <div class="rx-top"><div><div class="rx-clinic-name">${esc(org.name || 'Clínica')}</div>${meta.length ? `<div class="rx-clinic-meta">${meta.map((m) => esc(m as string)).join(' · ')}</div>` : ''}</div><div class="rx-kind">Epicrisis</div></div>
    <div class="rx-patient"><div><b>Paciente:</b> ${esc(pat?.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(pat?.document || '—')}</span><span><b>Edad:</b> ${age}</span></div></div>
    <div style="font-size:13.5px;line-height:1.5;margin-top:12px">
      <div class="rp-row"><span><b>Ingreso:</b> ${fmtDate(datos.admitted_at)}</span><span><b>Alta:</b> ${datos.discharged_at ? fmtDate(datos.discharged_at) : ed.fecha_alta ? fmtDate(ed.fecha_alta) : '—'}</span></div>
      ${fila('Médico tratante', prof ? titleCase(prof.name) : '')}
      ${fila('Diagnóstico de ingreso', datos.diagnosis)}
      ${fila('Diagnóstico de egreso', ed.dx_egreso)}
      ${fila('Diagnósticos CIE-10', ed.dx_cie)}
      <hr style="border:none;border-top:1px solid #ccc;margin:12px 0">
      ${fila('Resumen de evolución', ed.resumen)}
      ${fila('Tratamientos realizados', ed.tratamientos)}
      ${fila('Indicaciones de alta', ed.indicaciones)}
      ${fila('Pendientes', ed.pendientes)}
      ${fila('Destino de alta', ed.destino)}
      ${fila('Control', ed.control)}
      ${ed.enf_resumen ? '<hr style="border:none;border-top:1px solid #ccc;margin:12px 0"><div style="font-weight:700;color:#0a3a2e;margin-bottom:6px">Epicrisis de enfermería</div>' : ''}
      ${fila('Resumen de enfermería', ed.enf_resumen)}
      ${fila('Estado al alta', ed.enf_estado)}
      ${fila('Cuidados y procedimientos', ed.enf_cuidados)}
      ${fila('Educación al alta', ed.enf_educacion)}
      ${fila('Indicaciones de enfermería', ed.enf_indicaciones)}
    </div>
    <div class="rx-sign" style="margin-top:50px"><div class="rx-sign-line">${prof ? esc(titleCase(prof.name)) : esc(userName || '')}</div><div class="rx-sign-sub">Médico tratante · Firma y sello</div></div>
  </div>`
}
