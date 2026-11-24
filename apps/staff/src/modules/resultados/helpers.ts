import { EXAM_CATS } from '../urgencia/constants'
import type { CategoriaExamen } from '../urgencia/types'

/**
 * "Cargar resultados desde Excel" — carga masiva de `exam_results`. No
 * existe en index.html (ahí los resultados se cargan uno por uno con
 * `addResult()`); sigue el mismo patrón de "pegar desde Excel" que
 * `parsearPreciosExcel()` (`modules/administracion/helpers.ts`): una fila
 * por resultado, columnas separadas por tabulación, revisar antes de guardar.
 *
 * Columnas, en este orden: Cédula · Examen · Categoría · Fecha · Informe · Link
 * · Analito · Valor · Unidad. Solo cédula y examen son obligatorios. Las tres
 * últimas (2026-10-09) cargan valores: varias filas con la misma cédula,
 * examen y fecha se juntan en un solo resultado con un valor por fila (el
 * rango lo pone la base según sexo y edad del paciente).
 */
export const MAX_FILAS_CARGA = 500

export interface FilaResultado {
  /** Número de fila en el texto pegado (1-based), para los mensajes de error. */
  fila: number
  documento: string
  name: string
  category: CategoriaExamen
  /** `YYYY-MM-DD` */
  performedAt: string
  report: string
  fileUrl: string
  valores: { analito: string; valor: string; unidad: string }[]
}

export interface ResultadoParseResultados {
  filas: FilaResultado[]
  errores: string[]
}

function sinTildes(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

/** Acepta la clave (`imagenologia`) o el nombre visible (`Imagenología`); vacío = laboratorio. */
export function categoriaDesdeTexto(texto: string): CategoriaExamen | null {
  const t = sinTildes(texto).replace(/\s+/g, '_')
  if (!t) return 'laboratorio'
  for (const [k, label] of Object.entries(EXAM_CATS) as [CategoriaExamen, string][]) {
    if (t === k || t === sinTildes(label).replace(/\s+/g, '_')) return k
  }
  return null
}

/** Acepta `YYYY-MM-DD` o `DD/MM/YYYY` (también con `-` o `.`); vacío = `hoy`. Devuelve `null` si no se entiende o la fecha no existe. */
export function fechaDesdeTexto(texto: string, hoy: string): string | null {
  const t = texto.trim()
  if (!t) return hoy
  let y: number, m: number, d: number
  let r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)
  if (r) {
    y = +r[1]
    m = +r[2]
    d = +r[3]
  } else {
    r = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t)
    if (!r) return null
    d = +r[1]
    m = +r[2]
    y = +r[3]
  }
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** Solo los dígitos de una cédula: "V-12.345.678" y "12345678" son el mismo paciente. */
export function digitosDocumento(doc: string | null | undefined): string {
  return (doc || '').replace(/\D/g, '')
}

/**
 * Formas en que esa cédula puede estar guardada en `patients.document`, para
 * buscarla con un `in()` exacto (hoy conviven "30001117" y "V-00000001").
 */
export function variantesDocumento(doc: string): string[] {
  const t = doc.trim()
  const dig = digitosDocumento(t)
  const out = new Set<string>([t, t.toUpperCase()])
  if (dig) for (const v of [dig, `V-${dig}`, `V${dig}`, `E-${dig}`, `E${dig}`]) out.add(v)
  return [...out].filter(Boolean)
}

export function parsearResultadosExcel(texto: string, hoy: string): ResultadoParseResultados {
  const txt = (texto || '').replace(/\r/g, '').trim()
  if (!txt) return { filas: [], errores: ['No pegaste nada.'] }
  const filas: FilaResultado[] = []
  const errores: string[] = []
  const porClave = new Map<string, FilaResultado>()
  const lineas = txt.split('\n')
  // El tope es de filas pegadas (no de resultados): varias filas pueden juntarse en un resultado.
  const noVacias = lineas.filter((l) => l.trim()).length
  if (noVacias > MAX_FILAS_CARGA) {
    return { filas: [], errores: [`Son ${noVacias} filas: el máximo por carga es ${MAX_FILAS_CARGA}. Partilo en varias cargas.`] }
  }
  lineas.forEach((linea, i) => {
    if (!linea.trim()) return
    const n = i + 1
    // El informe puede traer ";" — solo se usa como separador si la fila no tiene tabulaciones.
    const c = (linea.includes('\t') ? linea.split('\t') : linea.split(';')).map((x) => x.trim())
    const [documento = '', name = '', cat = '', fecha = '', report = '', fileUrl = '', analito = '', valor = '', unidad = ''] = c
    if (!digitosDocumento(documento)) {
      errores.push(`Fila ${n}: sin cédula.`)
      return
    }
    if (!name) {
      errores.push(`Fila ${n} (${documento}): sin nombre de examen.`)
      return
    }
    const category = categoriaDesdeTexto(cat)
    if (!category) {
      errores.push(`Fila ${n} (${documento}): la categoría "${cat}" no existe.`)
      return
    }
    const performedAt = fechaDesdeTexto(fecha, hoy)
    if (!performedAt) {
      errores.push(`Fila ${n} (${documento}): la fecha "${fecha}" no se entiende (usá DD/MM/AAAA).`)
      return
    }
    if (fileUrl && !/^https?:\/\//i.test(fileUrl)) {
      errores.push(`Fila ${n} (${documento}): el link "${fileUrl}" tiene que empezar con http:// o https://.`)
      return
    }
    if (!!analito !== !!valor) {
      errores.push(`Fila ${n} (${documento}): ${analito ? `falta el valor de "${analito}"` : `el valor "${valor}" no tiene analito`}.`)
      return
    }
    const valores = analito ? [{ analito, valor, unidad }] : []
    const clave = digitosDocumento(documento) + '|' + sinTildes(name) + '|' + performedAt
    const previa = porClave.get(clave)
    if (previa) {
      previa.valores.push(...valores)
      if (!previa.report) previa.report = report
      if (!previa.fileUrl) previa.fileUrl = fileUrl
      return
    }
    const f: FilaResultado = { fila: n, documento, name, category, performedAt, report, fileUrl, valores }
    porClave.set(clave, f)
    filas.push(f)
  })
  return { filas, errores }
}
