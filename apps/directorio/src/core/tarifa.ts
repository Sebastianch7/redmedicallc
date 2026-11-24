/** Cómo se muestra el precio de la consulta según la previsión (`tarifa_consulta` en la base). Puro. */

export interface Tarifa {
  prevision: string
  precio: number | string | null
  moneda: string
  convenio: boolean
  sin_tarifa?: boolean
}

export function montoTarifa(t: Pick<Tarifa, 'precio' | 'moneda'> | null | undefined): string | null {
  if (!t || t.precio == null || t.precio === '') return null
  const n = Number(t.precio)
  if (!Number.isFinite(n)) return null
  const decimales = t.moneda === 'CLP' ? 0 : Number.isInteger(n) ? 0 : 2
  // es-CL: separa miles también en números de 4 cifras ($9.990), como se escribe en Chile.
  return `${t.moneda} ${n.toLocaleString('es-CL', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}`
}

/** "Convenio Isapre Colmena", "Particular" o "Sin convenio con FONASA · particular". */
export function etiquetaTarifa(t: Tarifa | null | undefined, nombrePrevision: (codigo: string) => string): string {
  if (!t) return ''
  if (t.prevision === 'particular') return 'Particular'
  const nombre = nombrePrevision(t.prevision)
  if (t.convenio && !t.sin_tarifa) return `Convenio ${nombre}`
  if (t.convenio) return `Convenio ${nombre} · precio particular`
  return `Sin convenio con ${nombre} · particular`
}
