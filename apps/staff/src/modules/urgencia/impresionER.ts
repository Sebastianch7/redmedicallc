import { ageFromBirthdate, fmtDate, fmtDateTime } from '@redmedica/date-utils'
import { esc } from '../../core/esc'
import type { OrganizationInfo } from '../../core/estado'
import { DISPO, MED_ST } from './constants'
import type { DatosImpresionER, NotaClinica, TipoNota } from './types'

function clinicaMeta(org: OrganizationInfo): string {
  return [org.address, org.phone ? 'Tel: ' + org.phone : null, org.rif ? 'RIF: ' + org.rif : null].filter(Boolean).join(' · ')
}

function notaHtml(notas: NotaClinica[], kind: TipoNota, titulo: string): string {
  const arr = notas.filter((n) => n.kind === kind)
  if (!arr.length) return ''
  return `<div class="rx-section-t">${titulo}</div><div class="rx-note" style="background:#fff;padding:0 0 8px">${arr.map((n) => esc(n.content)).join('<br>')}</div>`
}

/**
 * Igual a `printERSummary()` (index.html:7040-7074) — el botón "Imprimir
 * atención" del header de la ficha: un solo documento con todo junto.
 */
export function resumenERHtml(datos: DatosImpresionER, org: OrganizationInfo): string {
  const v = datos.visita
  const pat = v.patients
  const prof = v.professionals
  const age = ageFromBirthdate(pat?.birthdate ?? null)
  const meta = clinicaMeta(org)
  const vitalsBlock = datos.vitales.length
    ? `<div class="rx-section-t">Signos vitales</div><ul class="rx-list">` +
      datos.vitales
        .map(
          (x) =>
            `<li class="rx-li"><div class="rx-li-sub">${fmtDateTime(x.measured_at)} — FC ${x.heart_rate != null ? x.heart_rate : '-'} · SatO₂ ${x.spo2 != null ? x.spo2 : '-'}% · PA ${(x.bp_systolic != null ? x.bp_systolic : '-') + '/' + (x.bp_diastolic != null ? x.bp_diastolic : '-')} · FR ${x.resp_rate != null ? x.resp_rate : '-'} · T° ${x.temperature != null ? x.temperature : '-'} · EVA ${x.pain_eva != null ? x.pain_eva : '-'}</div></li>`
        )
        .join('') +
      `</ul>`
    : ''
  const medsBlock = datos.medicamentos.length
    ? `<div class="rx-section-t">Tratamiento / medicamentos</div><ul class="rx-list">` +
      datos.medicamentos
        .map(
          (m) =>
            `<li class="rx-li"><div class="rx-li-main">${esc(m.medication)}${m.dose ? ' — ' + esc(m.dose) : ''}${m.route ? ' (' + esc(m.route) + ')' : ''}</div>${m.frequency ? `<div class="rx-li-sub">${esc(m.frequency)} · ${MED_ST[m.status] || m.status}</div>` : ''}</li>`
        )
        .join('') +
      `</ul>`
    : ''
  const rxBlock = datos.recetaItems.length
    ? `<div class="rx-section-t">Récipe · indicaciones para la casa</div><ul class="rx-list">` +
      datos.recetaItems.map((it) => `<li class="rx-li"><div class="rx-li-main">${esc(it.medication)}${it.dose ? ' — ' + esc(it.dose) : ''}</div>${it.instructions ? `<div class="rx-li-sub">${esc(it.instructions)}</div>` : ''}</li>`).join('') +
      `</ul>`
    : ''

  return `<div class="rx-doc">
    <div class="rx-top">
      <div><div class="rx-clinic-name">${esc(org.name || 'Clínica')}</div>${meta ? `<div class="rx-clinic-meta">${esc(meta)}</div>` : ''}</div>
      <div class="rx-kind">Epicrisis / alta de urgencia<small>${fmtDate(v.arrived_at)}</small></div>
    </div>
    <div class="rx-patient">
      <div><b>Paciente:</b> ${esc(pat?.name || '')}</div>
      <div class="rp-row"><span><b>C.I.:</b> ${esc(pat?.document || '—')}</span>${age != null ? `<span><b>Edad:</b> ${age} años</span>` : ''}<span><b>Motivo de consulta:</b> ${esc(v.chief_complaint || '—')}</span></div>
    </div>
    ${notaHtml(datos.notas, 'anamnesis', 'Anamnesis / historia')}${notaHtml(datos.notas, 'examen_fisico', 'Examen físico')}${vitalsBlock}${notaHtml(datos.notas, 'evolucion', 'Evolución')}
    ${v.diagnosis ? `<div class="rx-note"><b>Diagnóstico:</b> ${esc(v.diagnosis)}</div>` : ''}
    ${medsBlock}
    ${rxBlock}
    ${v.disposition ? `<div class="rx-note"><b>Destino:</b> ${DISPO[v.disposition] || v.disposition}</div>` : ''}
    <div class="rx-sign"><div class="rx-sign-line">${esc(prof ? prof.name : '')}</div><div class="rx-sign-sub">${esc(prof && prof.specialty ? prof.specialty : '')}${prof && prof.license ? ' · ' + esc(prof.license) : ''}</div></div>
  </div>`
}

/**
 * Igual a `printIndicacionesER()` (index.html:6981-6992) — el botón
 * "Imprimir" del panel "Indicaciones de alta": una hoja aparte solo con esas
 * notas, para entregarle al paciente sin imprimir la epicrisis completa.
 * `null` si todavía no hay ninguna indicación cargada (mismo guard que el
 * original, ahí como early-return con toast).
 */
export function indicacionesERHtml(datos: DatosImpresionER, org: OrganizationInfo): string | null {
  const notas = datos.notas.filter((n) => n.kind === 'indicaciones_alta')
  if (!notas.length) return null
  const v = datos.visita
  const pat = v.patients
  const prof = v.professionals
  const age = ageFromBirthdate(pat?.birthdate ?? null)
  const meta = clinicaMeta(org)
  return `<div class="rx-doc">
    <div class="rx-top"><div><div class="rx-clinic-name">${esc(org.name || 'Clínica')}</div>${meta ? `<div class="rx-clinic-meta">${esc(meta)}</div>` : ''}</div><div class="rx-kind">Indicaciones<small>${fmtDate(new Date())}</small></div></div>
    <div class="rx-patient"><div><b>Paciente:</b> ${esc(pat?.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(pat?.document || '—')}</span>${age != null ? `<span><b>Edad:</b> ${age} años</span>` : ''}</div></div>
    <div style="font-size:13.5px;line-height:1.6;margin-top:14px">${notas.map((n) => `<div style="margin-bottom:10px">${esc(n.content).replace(/\n/g, '<br>')}</div>`).join('')}</div>
    <div class="rx-sign" style="margin-top:50px"><div class="rx-sign-line">${esc(prof ? prof.name : '')}</div><div class="rx-sign-sub">${prof?.specialty ? esc(prof.specialty) + ' · ' : ''}${prof?.license ? 'Reg. ' + esc(prof.license) : ''}</div></div>
  </div>`
}

/**
 * Igual a `printAltaCompletaER()` (index.html:7076-7135) — el botón del
 * modal post-"Fin Consulta", 3 hojas separadas por `page-break-before`.
 * **No** comparte los bloques de `resumenERHtml()` a propósito: el original
 * tampoco lo hace (cada función define los suyos por separado) y difieren en
 * detalles reales — acá "Motivo" vs. allá "Motivo de consulta", la firma acá
 * suma "Firma y sello"/`Reg.`/el fallback a `userName` que allá no tiene —
 * unificarlos sería "arreglar" una inconsistencia del original, no migrarla.
 */
export function altaCompletaERHtml(datos: DatosImpresionER, org: OrganizationInfo, userName: string): string {
  const v = datos.visita
  const pat = v.patients
  const prof = v.professionals
  const age = ageFromBirthdate(pat?.birthdate ?? null)
  const meta = clinicaMeta(org)
  const hoy = fmtDate(new Date())
  const membrete = (kind: string, fecha?: string) =>
    `<div class="rx-top"><div><div class="rx-clinic-name">${esc(org.name || 'Clínica')}</div>${meta ? `<div class="rx-clinic-meta">${esc(meta)}</div>` : ''}</div><div class="rx-kind">${kind}<small>${fecha || hoy}</small></div></div>`
  const paciente = `<div class="rx-patient"><div><b>Paciente:</b> ${esc(pat?.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(pat?.document || '—')}</span>${age != null ? `<span><b>Edad:</b> ${age} años</span>` : ''}<span><b>Motivo:</b> ${esc(v.chief_complaint || '—')}</span></div></div>`
  const firma = `<div class="rx-sign" style="margin-top:52px"><div class="rx-sign-line">${esc(prof ? prof.name : userName || '')}</div><div class="rx-sign-sub">${esc(prof && prof.specialty ? prof.specialty : '')}${prof && prof.license ? ' · Reg. ' + esc(prof.license) : ''} · Firma y sello</div></div>`
  const vitalsBlock = datos.vitales.length
    ? `<div class="rx-section-t">Signos vitales</div><ul class="rx-list">` +
      datos.vitales
        .map(
          (x) =>
            `<li class="rx-li"><div class="rx-li-sub">${fmtDateTime(x.measured_at)} — FC ${x.heart_rate != null ? x.heart_rate : '-'} · SatO₂ ${x.spo2 != null ? x.spo2 : '-'}% · PA ${(x.bp_systolic != null ? x.bp_systolic : '-') + '/' + (x.bp_diastolic != null ? x.bp_diastolic : '-')} · FR ${x.resp_rate != null ? x.resp_rate : '-'} · T° ${x.temperature != null ? x.temperature : '-'} · EVA ${x.pain_eva != null ? x.pain_eva : '-'}</div></li>`
        )
        .join('') +
      `</ul>`
    : ''

  // ---- HOJA 1: Epicrisis / resumen de urgencia ----
  const hoja1 = `<div class="rx-doc">
    ${membrete('Epicrisis / alta de urgencia', fmtDate(v.arrived_at))}
    ${paciente}
    ${notaHtml(datos.notas, 'anamnesis', 'Anamnesis / historia')}${notaHtml(datos.notas, 'examen_fisico', 'Examen físico')}${vitalsBlock}${notaHtml(datos.notas, 'evolucion', 'Evolución')}
    ${v.diagnosis ? `<div class="rx-note"><b>Diagnóstico:</b> ${esc(v.diagnosis)}</div>` : ''}
    ${v.disposition ? `<div class="rx-note"><b>Destino:</b> ${DISPO[v.disposition] || v.disposition}</div>` : ''}
    ${firma}
  </div>`

  // ---- HOJA 2: Tratamiento (medicamentos indicados en la atención) ----
  const indicAlta = datos.notas.filter((n) => n.kind === 'indicaciones_alta')
  let hoja2 = ''
  if (datos.medicamentos.length || indicAlta.length) {
    const medsList = datos.medicamentos.length
      ? `<ul class="rx-list">` +
        datos.medicamentos.map((m) => `<li class="rx-li"><div class="rx-li-main">${esc(m.medication)}${m.dose ? ' — ' + esc(m.dose) : ''}${m.route ? ' (' + esc(m.route) + ')' : ''}</div>${m.frequency ? `<div class="rx-li-sub">${esc(m.frequency)}</div>` : ''}</li>`).join('') +
        `</ul>`
      : ''
    const indicTxt = indicAlta.length ? indicAlta.map((n) => esc(n.content)).join('<br>') : ''
    hoja2 = `<div class="rx-doc" style="page-break-before:always">
      ${membrete('Tratamiento e indicaciones')}
      ${paciente}
      <div style="font-family:var(--font-display);font-size:30px;color:var(--primary);margin:14px 0 6px">℞</div>
      ${medsList || '<div class="rx-note" style="color:var(--ink-faint)">Sin medicamentos indicados durante la atención.</div>'}
      ${indicTxt ? `<div class="rx-note" style="margin-top:10px"><b>Indicaciones:</b><br>${indicTxt}</div>` : ''}
      ${firma}
    </div>`
  }

  // ---- HOJA 3: Récipe médico (récipes cargadas) ----
  let hoja3 = ''
  if (datos.recetaItems.length) {
    hoja3 = `<div class="rx-doc" style="page-break-before:always">
      ${membrete('Récipe médico')}
      ${paciente}
      <div style="font-family:var(--font-display);font-size:30px;color:var(--primary);margin:14px 0 6px">℞</div>
      <ul class="rx-list">${datos.recetaItems.map((it) => `<li class="rx-li"><div class="rx-li-main">${esc(it.medication)}${it.dose ? ' — ' + esc(it.dose) : ''}</div>${it.instructions ? `<div class="rx-li-sub">${esc(it.instructions)}</div>` : ''}</li>`).join('')}</ul>
      ${firma}
    </div>`
  }

  return hoja1 + hoja2 + hoja3
}
