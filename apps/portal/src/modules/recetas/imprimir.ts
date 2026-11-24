import { fecha } from '@redmedica/date-utils'
import { esc } from '../../core/esc'
import { membreteHtml } from '../../core/imprimir'
import { dosisMedicamento, frecuenciaMedicamento, nombreExamen, nombreMedicamento } from '../../core/itemsDocumento'
import type { Certificado, ClinicaInfo, OrdenExamen, Paciente, Receta } from '../../core/estado'

/**
 * Hoja de receta u orden reimpresa — igual a `imprimir(tipo,i)` de
 * portal.html:1829-1853. Siempre marcada "COPIA · REIMPRESIÓN" con la
 * fecha de emisión ORIGINAL, nunca la de hoy — regla de negocio explícita
 * del original (T3.recetas.2), no una decisión de esta migración.
 */
export function recetaOrdenHtml(
  tipo: 'receta' | 'orden',
  clinica: ClinicaInfo,
  paciente: Paciente,
  doc: Receta | OrdenExamen
): string {
  const filas =
    tipo === 'receta'
      ? ((doc as Receta).items || [])
          .map(
            (m) =>
              `<tr><td>${esc(nombreMedicamento(m))}</td><td>${esc(dosisMedicamento(m))}</td>` +
              `<td>${esc(frecuenciaMedicamento(m))}</td><td>${esc(m.duracion || '')}</td></tr>`
          )
          .join('')
      : ((doc as OrdenExamen).items || [])
          .map((x) => `<tr><td colspan="4">${esc(nombreExamen(x))}</td></tr>`)
          .join('')
  const cab =
    tipo === 'receta'
      ? '<tr><th>Medicamento</th><th>Dosis</th><th>Frecuencia</th><th>Duración</th></tr>'
      : '<tr><th colspan="4">Exámenes solicitados</th></tr>'
  return `<div class="hoja">
    ${membreteHtml(clinica)}
    <h3>${tipo === 'receta' ? 'RECETA MÉDICA' : 'ORDEN DE EXÁMENES'}</h3>
    <div><b>Paciente:</b> ${esc(paciente.nombre)} · <b>Documento:</b> ${esc(paciente.documento || '')}</div>
    <div><b>Fecha de emisión original:</b> ${fecha(doc.fecha)}</div>
    <div class="sello">COPIA · REIMPRESIÓN — emitida originalmente el ${fecha(doc.fecha)}</div>
    <table><thead>${cab}</thead><tbody>${filas}</tbody></table>
    ${doc.notas ? `<p><b>Indicaciones:</b> ${esc(doc.notas)}</p>` : ''}
    <div class="firma">${esc(doc.medico || '')}<br>${doc.licencia ? 'Reg. ' + esc(doc.licencia) : ''}</div>
    <div class="pie">Documento reimpreso desde el portal el ${fecha(new Date(), true)}.
      No válido para medicamentos controlados. Ante cualquier duda, consultá con tu médico tratante.</div>
  </div>`
}

/** Hoja de certificado reimpreso — igual a `imprimirCert(i)` de portal.html:1809-1826. */
export function certificadoHtml(clinica: ClinicaInfo, paciente: Paciente, c: Certificado): string {
  return `<div class="hoja">
    ${membreteHtml(clinica)}
    <h3 style="text-align:center;letter-spacing:.05em;margin:22px 0 16px">CERTIFICADO MÉDICO</h3>
    <div><b>Paciente:</b> ${esc(paciente.nombre)} · <b>Documento:</b> ${esc(paciente.documento || '')}</div>
    <div><b>Fecha de emisión:</b> ${fecha(c.fecha)} · <b>Folio:</b> ${esc(c.folio)}</div>
    <div class="sello">COPIA · REIMPRESIÓN — emitido originalmente el ${fecha(c.fecha)}</div>
    <p style="font-size:14px;line-height:1.9;text-align:justify;margin-top:14px">${esc(c.texto || '')}</p>
    ${c.dias ? `<p style="margin-top:10px"><b>Días de reposo:</b> ${c.dias}</p>` : ''}
    <div class="firma">${esc(c.medico || '')}<br>Médico tratante</div>
    <div class="pie">Copia descargada desde el portal el ${fecha(new Date(), true)}.
      El original con firma y sello está en ${esc(clinica.nombre)}. Folio ${esc(c.folio)}.</div>
  </div>`
}
