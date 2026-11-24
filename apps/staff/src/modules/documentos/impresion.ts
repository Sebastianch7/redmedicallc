import { ageFromBirthdate, fmtDate } from '@redmedica/date-utils'
import { esc } from '../../core/esc'

/**
 * Hojas imprimibles de documentos clínicos — igual a `printCertificado()`,
 * `printRecipe()` y `printConsentimiento()` de index.html:2057-2200. Funciones
 * puras (devuelven HTML para `imprimirEnPapel()`), mismo criterio que
 * `modules/pacientes/impresionTratamiento.ts`.
 */
export interface PacienteDoc {
  name: string
  document: string | null
  birthdate: string | null
  address?: string | null
}

export interface MembreteDoc {
  organizacion: { name?: string; address?: string | null; phone?: string | null; rif?: string | null }
  userName: string
  userSpecialty: string
  userLicense: string
}

export type TipoCertificado = 'reposo' | 'asistencia' | 'salud' | 'libre'

export const TIPOS_CERTIFICADO: Array<{ id: TipoCertificado; label: string }> = [
  { id: 'reposo', label: 'Reposo médico' },
  { id: 'asistencia', label: 'Constancia de asistencia' },
  { id: 'salud', label: 'Certificado de salud' },
  { id: 'libre', label: 'Otro (texto libre)' },
]

export interface DatosCertificado {
  tipo: TipoCertificado
  /** `YYYY-MM-DD` */
  fecha: string
  dias: string
  dx: string
  obs: string
  textoLibre: string
}

export interface ItemRecipe {
  name: string
  dose: string
}

export const TEXTO_CONSENTIMIENTO = `Declaro que el/la médico(a) tratante me ha explicado, en lenguaje claro y comprensible, la naturaleza del procedimiento indicado, sus objetivos, los beneficios esperados, los riesgos y complicaciones posibles, así como las alternativas existentes.

He podido realizar todas las preguntas y me han sido respondidas satisfactoriamente. Comprendo que ningún procedimiento está exento de riesgos y que no se me puede garantizar un resultado determinado.

En pleno uso de mis facultades, otorgo mi CONSENTIMIENTO LIBRE E INFORMADO para la realización del procedimiento.`

/** Igual a `medSignSub()` de index.html:1973. */
export function firmaSub(m: MembreteDoc): string {
  return [m.userSpecialty, m.userLicense ? 'Reg. ' + m.userLicense : ''].filter(Boolean).join(' · ')
}

function encabezado(m: MembreteDoc, kind: string, hoy: string): string {
  const o = m.organizacion
  const meta = [o.address, o.phone ? 'Tel: ' + o.phone : null, o.rif ? 'RIF: ' + o.rif : null].filter(Boolean).map((x) => esc(x as string)).join(' · ')
  return `<div class="rx-top"><div><div class="rx-clinic-name">${esc(o.name || 'Clínica')}</div>${meta ? `<div class="rx-clinic-meta">${meta}</div>` : ''}</div><div class="rx-kind">${kind}<small>${hoy}</small></div></div>`
}

function firmaMedico(m: MembreteDoc, margen: number): string {
  const sub = firmaSub(m)
  return `<div class="rx-sign" style="margin-top:${margen}px"><div class="rx-sign-line">${esc(m.userName)}</div><div class="rx-sign-sub">${sub ? esc(sub) + ' · ' : ''}Médico tratante · Firma y sello</div></div>`
}

/**
 * Cuerpo del certificado, en HTML — igual a la rama `type===...` de
 * `printCertificado()` (index.html:2067-2071). El texto sin etiquetas es lo
 * que se guarda en `certificates` vía `certificado_guardar`.
 */
export function cuerpoCertificado(p: PacienteDoc, d: DatosCertificado): string {
  const hoy = fmtDate(d.fecha)
  const nm = esc(p.name || '')
  const doc = esc(p.document || '—')
  const age = p.birthdate ? ageFromBirthdate(p.birthdate) : null
  const ageStr = age != null ? `, de ${age} años de edad` : ''
  const addrStr = p.address ? `, domiciliado(a) en ${esc(p.address)}` : ''
  const dx = d.dx.trim()
  if (d.tipo === 'reposo')
    return `Quien suscribe hace constar que el/la paciente <b>${nm}</b>, titular de la C.I. ${doc}${ageStr}${addrStr}, fue evaluado(a) en consulta médica en la fecha ${hoy}, ameritando <b>reposo médico por ${esc(d.dias || '—')} día(s)</b> a partir de la presente fecha${dx ? `, por presentar: ${esc(dx)}` : ''}.`
  if (d.tipo === 'asistencia')
    return `Quien suscribe hace constar que el/la paciente <b>${nm}</b>, titular de la C.I. ${doc}${ageStr}${addrStr}, asistió a consulta médica en esta institución en la fecha ${hoy}${dx ? `, por motivo de: ${esc(dx)}` : ''}.`
  if (d.tipo === 'salud')
    return `Quien suscribe hace constar que el/la paciente <b>${nm}</b>, titular de la C.I. ${doc}${ageStr}${addrStr}, fue evaluado(a) en la fecha ${hoy} y, al momento del examen, se encuentra en <b>buen estado de salud general</b>${dx ? `. ${esc(dx)}` : ''}.`
  return esc(d.textoLibre.trim())
}

/** El texto plano que se guarda (sin etiquetas HTML) — igual a `body.replace(/<[^>]+>/g,'')`. */
export function textoPlano(html: string): string {
  return html.replace(/<[^>]+>/g, '')
}

export function certificadoHtml(p: PacienteDoc, m: MembreteDoc, d: DatosCertificado, folio: string | null): string {
  const hoy = fmtDate(d.fecha)
  const obs = d.obs.trim()
  return `<div class="rx-doc">
    ${encabezado(m, 'Certificado médico', hoy)}
    <h2 style="text-align:center;font-family:var(--font-display);letter-spacing:.04em;margin:26px 0 20px;font-size:20px">CERTIFICADO MÉDICO</h2>
    <p style="font-size:15px;line-height:1.9;text-align:justify">${cuerpoCertificado(p, d)}${obs ? `<br><br>${esc(obs)}` : ''}</p>
    <p style="font-size:14px;margin-top:18px">Se expide la presente constancia a solicitud de la parte interesada, en la fecha ${hoy}.</p>
    ${firmaMedico(m, 64)}
    ${folio ? `<div style="margin-top:16px;font-size:11px;color:#666">Folio ${esc(folio)} · Verificable en ${esc(m.organizacion.name || 'la clínica')}</div>` : ''}
  </div>`
}

/** El récipe muestra la edad; el consentimiento, en su lugar, el procedimiento (igual al original). */
function bloquePaciente(p: PacienteDoc, opts: { edad: boolean; extra?: string }): string {
  const age = opts.edad && p.birthdate ? ageFromBirthdate(p.birthdate) : null
  return `<div class="rx-patient"><div><b>Paciente:</b> ${esc(p.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(p.document || '—')}</span>${age != null ? `<span><b>Edad:</b> ${age} años</span>` : ''}${opts.extra || ''}</div></div>`
}

export function recipeHtml(p: PacienteDoc, m: MembreteDoc, items: ItemRecipe[], obs: string): string {
  const hoy = fmtDate(new Date())
  const o = obs.trim()
  return `<div class="rx-doc">
    ${encabezado(m, 'Récipe médico', hoy)}
    ${bloquePaciente(p, { edad: true })}
    <div style="font-family:var(--font-display);font-size:30px;color:var(--primary);margin:14px 0 4px">℞</div>
    <ul class="rx-list">${items.map((it) => `<li class="rx-li"><div class="rx-li-main">${esc(it.name)}</div>${it.dose ? `<div class="rx-li-sub">${esc(it.dose)}</div>` : ''}</li>`).join('')}</ul>
    ${o ? `<div class="rx-note"><b>Indicaciones:</b> ${esc(o)}</div>` : ''}
    ${firmaMedico(m, 56)}
  </div>`
}

export function consentimientoHtml(p: PacienteDoc, m: MembreteDoc, procedimiento: string, texto: string): string {
  const hoy = fmtDate(new Date())
  const proc = procedimiento.trim()
  const sub = firmaSub(m)
  return `<div class="rx-doc">
    ${encabezado(m, 'Consentimiento', hoy)}
    <h2 style="text-align:center;font-family:var(--font-display);letter-spacing:.03em;margin:24px 0 16px;font-size:19px">CONSENTIMIENTO INFORMADO</h2>
    ${bloquePaciente(p, { edad: false, extra: proc ? `<span><b>Procedimiento:</b> ${esc(proc)}</span>` : '' })}
    <p style="font-size:14px;line-height:1.85;text-align:justify;white-space:pre-line;margin-top:12px">${esc(texto.trim())}</p>
    <div style="display:flex;gap:40px;margin-top:70px">
      <div style="flex:1;text-align:center;border-top:1px solid #333;padding-top:6px;font-size:13px">Firma del paciente / representante<br>C.I.: _______________</div>
      <div style="flex:1;text-align:center;border-top:1px solid #333;padding-top:6px;font-size:13px">${esc(m.userName)}${sub ? '<br>' + esc(sub) : ''}<br>Médico tratante</div>
    </div>
    <div style="text-align:center;margin-top:20px;font-size:13px">Fecha: ${hoy}</div>
  </div>`
}

export interface FirmaProfesional {
  name: string
  specialty?: string | null
  license?: string | null
}

export interface RecetaImprimible {
  items: Array<{ medication?: string; dose?: string; instructions?: string }>
  notes: string | null
  fecha: string
}

/**
 * Igual a `printDocument('receta', rec)` de index.html:5766-5800. Firma el
 * profesional de la receta (no quien imprime); si la receta no tiene
 * profesional, la línea de firma queda en blanco, igual al original.
 */
export function recetaHtml(p: PacienteDoc, m: MembreteDoc, r: RecetaImprimible, prof: FirmaProfesional | null): string {
  const lista = r.items
    .map((it, i) => `<li class="rx-li"><div class="rx-li-main">${i + 1}. ${esc(it.medication || '')}${it.dose ? ' — ' + esc(it.dose) : ''}</div>${it.instructions ? `<div class="rx-li-sub">${esc(it.instructions)}</div>` : ''}</li>`)
    .join('')
  return `<div class="rx-doc">
    ${encabezado(m, 'Receta médica', fmtDate(r.fecha))}
    ${bloquePaciente(p, { edad: true })}
    <div class="rx-section-t">Indicación</div>
    <ul class="rx-list">${lista}</ul>
    ${r.notes ? `<div class="rx-note"><b>Indicaciones:</b> ${esc(r.notes)}</div>` : ''}
    <div class="rx-sign"><div class="rx-sign-line">${esc(prof?.name || '')}</div><div class="rx-sign-sub">${esc(prof?.specialty || '')}${prof?.license ? ' · ' + esc(prof.license) : ''}</div></div>
  </div>`
}

export interface OrdenImprimible {
  items: Array<{ name?: string; category?: string }>
  clinicalInfo: string | null
  fecha: string
}

/**
 * Igual a `printExamOrder(orderId, patientId)` de index.html:5689-5710:
 * exámenes agrupados por categoría. Firma el profesional que pidió la orden;
 * sin profesional, quien imprime.
 */
export function ordenExamenHtml(p: PacienteDoc, m: MembreteDoc, o: OrdenImprimible, prof: FirmaProfesional | null, nombreCategoria: (k: string) => string): string {
  const porCat: Record<string, string[]> = {}
  for (const it of o.items) (porCat[it.category || 'otros'] ||= []).push(it.name || '')
  const cuerpo = Object.keys(porCat)
    .map((cat) => `<div class="rx-section-t">${esc(nombreCategoria(cat))}</div><ul class="rx-list">${porCat[cat].map((n) => `<li class="rx-li"><div class="rx-li-main">${esc(n)}</div></li>`).join('')}</ul>`)
    .join('')
  const firmaNombre = prof ? prof.name : m.userName
  const firmaDetalle = [prof?.specialty ? esc(prof.specialty) : '', prof?.license ? 'Reg. ' + esc(prof.license) : ''].filter(Boolean).join(' · ')
  return `<div class="rx-doc">
    ${encabezado(m, 'Orden de exámenes', fmtDate(o.fecha))}
    <div class="rx-patient"><div><b>Paciente:</b> ${esc(p.name || '')}</div><div class="rp-row"><span><b>C.I.:</b> ${esc(p.document || '—')}</span><span><b>Edad:</b> ${p.birthdate ? ageFromBirthdate(p.birthdate) + ' años' : '—'}</span></div></div>
    ${cuerpo || '<div class="rx-li">Sin exámenes</div>'}
    ${o.clinicalInfo ? `<div class="rx-note" style="margin-top:10px"><b>Información clínica:</b> ${esc(o.clinicalInfo)}</div>` : ''}
    <div class="rx-sign" style="margin-top:50px"><div class="rx-sign-line">${esc(firmaNombre)}</div><div class="rx-sign-sub">${firmaDetalle}</div></div>
  </div>`
}
