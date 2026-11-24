import { ageFromBirthdate, fmtDate } from '@redmedica/date-utils'
import { esc } from '../../core/esc'

export interface DatosImpresionTratamiento {
  paciente: { name: string; document: string | null; birthdate: string | null }
  organizacion: { name?: string; address?: string | null; phone?: string | null; rif?: string | null }
  userName: string
  userSpecialty: string
  userLicense: string
}

/** Igual a `printTratamiento()` de index.html:2185-2199 ("Imprimir como récipe" del campo Tratamiento e indicaciones). */
export function tratamientoHtml(d: DatosImpresionTratamiento, texto: string): string {
  const today = fmtDate(new Date())
  const lines = texto.split('\n').filter((l) => l.trim())
  const clinicMeta = [d.organizacion.address, d.organizacion.phone ? 'Tel: ' + d.organizacion.phone : null, d.organizacion.rif ? 'RIF: ' + d.organizacion.rif : null].filter(Boolean).map(esc).join(' · ')
  const age = d.paciente.birthdate ? ageFromBirthdate(d.paciente.birthdate) : null
  // Igual a `medSignSub()` de index.html:1973.
  const signSub = [d.userSpecialty, d.userLicense ? 'Reg. ' + d.userLicense : ''].filter(Boolean).join(' · ')
  return `<div class="rx-doc">
    <div class="rx-top"><div><div class="rx-clinic-name">${esc(d.organizacion.name || 'Clínica')}</div>${clinicMeta ? `<div class="rx-clinic-meta">${clinicMeta}</div>` : ''}</div><div class="rx-kind">Récipe médico<small>${today}</small></div></div>
    <div class="rx-patient"><div><b>Paciente:</b> ${esc(d.paciente.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(d.paciente.document || '—')}</span>${age != null ? `<span><b>Edad:</b> ${age} años</span>` : ''}</div></div>
    <div style="font-family: var(--font-display); font-size: 30px; color: var(--primary); margin: 14px 0 8px">℞</div>
    <div style="font-size: 15px; line-height: 1.9; white-space: pre-wrap">${lines.map((l) => esc(l)).join('<br>')}</div>
    <div class="rx-sign" style="margin-top: 56px"><div class="rx-sign-line">${esc(d.userName)}</div><div class="rx-sign-sub">${signSub ? signSub + ' · ' : ''}Médico tratante · Firma y sello</div></div>
  </div>`
}
