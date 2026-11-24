// Lectura de la tasa oficial del BCV (Bs por 1 USD). Separado del handler para poder probarlo sin red.

export interface TasaLeida {
  tasa: number
  /** Fecha valor (YYYY-MM-DD) que publica el BCV: la tasa rige desde ese día. */
  fecha: string
  fuente: 'bcv.org.ve' | 've.dolarapi.com'
}

/** "886,22710000" → 886.2271 (el BCV usa coma decimal y punto de miles). */
export function numeroVenezolano(s: string): number {
  return Number(s.trim().replace(/\./g, '').replace(',', '.'))
}

/** Saca la tasa del dólar y la fecha valor de la portada de bcv.org.ve. null si el formato cambió. */
export function leerPortadaBcv(html: string): TasaLeida | null {
  const bloque = html.match(/id="dolar"[\s\S]{0,1500}?<strong[^>]*>\s*([\d.,]+)\s*<\/strong>/)
  const fecha = html.match(/Fecha Valor:\s*<span[^>]*content="(\d{4}-\d{2}-\d{2})/)
  if (!bloque || !fecha) return null
  const tasa = numeroVenezolano(bloque[1])
  return Number.isFinite(tasa) && tasa > 0 ? { tasa, fecha: fecha[1], fuente: 'bcv.org.ve' } : null
}

/** Respaldo (la web del BCV se cae seguido): ve.dolarapi.com republica la tasa oficial. */
export function leerDolarApi(j: { promedio?: unknown; fechaActualizacion?: unknown; fuente?: unknown }): TasaLeida | null {
  const tasa = Number(j?.promedio)
  const fecha = typeof j?.fechaActualizacion === 'string' ? j.fechaActualizacion.slice(0, 10) : ''
  if (j?.fuente !== 'oficial' || !Number.isFinite(tasa) || tasa <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null
  return { tasa, fecha, fuente: 've.dolarapi.com' }
}

/**
 * Freno contra lecturas absurdas (un cambio de formato que lea otro número): más de 30% de diferencia con la última
 * tasa cargada no se registra sola; queda para que una persona la mire y la cargue a mano si es real.
 */
export function esCreible(nueva: number, anterior: number | null): boolean {
  if (anterior === null || anterior <= 0) return true
  return Math.abs(nueva / anterior - 1) <= 0.3
}
