import type { Experiencia, Formacion } from './types'

/**
 * Limpieza del perfil público antes de guardarlo, igual para la clínica y para
 * el propio médico: saca espacios, descarta filas a medio llenar y no manda
 * campos vacíos (la base guarda la experiencia sin claves nulas).
 */

/** Estudios con título; el resto de la fila puede quedar vacío. */
export function limpiarFormacion(lista: Formacion[]): Formacion[] {
  return lista
    .map((f) => ({ titulo: f.titulo.trim(), institucion: f.institucion.trim(), anio: String(f.anio || '').trim() }))
    .filter((f) => f.titulo)
}

/** Cargos con cargo y lugar (los dos obligatorios en la base). */
export function limpiarExperiencia(lista: Experiencia[]): Experiencia[] {
  return lista
    .map((x) => {
      const limpio: Experiencia = { cargo: (x.cargo || '').trim(), lugar: (x.lugar || '').trim() }
      for (const k of ['lugar_fisico', 'tipo', 'desde', 'hasta', 'detalle'] as const) {
        const v = (x[k] || '').trim()
        if (v) limpio[k] = v
      }
      return limpio
    })
    .filter((x) => x.cargo && x.lugar)
}

/** "Español, Inglés," → ['Español', 'Inglés']. */
export function separarIdiomas(texto: string): string[] {
  return texto
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Filas que se descartarían al guardar: sirve para avisar antes de perder lo escrito. */
export function experienciaIncompleta(lista: Experiencia[]): number {
  return lista.filter((x) => {
    const algo = Object.values(x).some((v) => String(v || '').trim())
    return algo && !((x.cargo || '').trim() && (x.lugar || '').trim())
  }).length
}
