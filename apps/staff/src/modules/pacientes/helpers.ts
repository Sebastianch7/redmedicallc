export type CategoriaIMC = 'bajo' | 'ok' | 'sobre' | 'obes'

export interface ResultadoIMC {
  valor: number
  categoria: CategoriaIMC
  texto: string
}

/**
 * Igual a `calcIMC()` de index.html:5355-5369 — mismos rangos de validación
 * (talla 50-260cm, peso 1-400kg) y mismos puntos de corte de categoría.
 */
export function calcularIMC(pesoKg: number | null, tallaCm: number | null): ResultadoIMC | null {
  if (!pesoKg || !tallaCm || tallaCm < 50 || tallaCm > 260 || pesoKg < 1 || pesoKg > 400) return null
  const imc = pesoKg / Math.pow(tallaCm / 100, 2)
  let categoria: CategoriaIMC
  let texto: string
  if (imc < 18.5) {
    categoria = 'bajo'
    texto = 'bajo peso'
  } else if (imc < 25) {
    categoria = 'ok'
    texto = 'normal'
  } else if (imc < 30) {
    categoria = 'sobre'
    texto = 'sobrepeso'
  } else if (imc < 35) {
    categoria = 'obes'
    texto = 'obesidad I'
  } else if (imc < 40) {
    categoria = 'obes'
    texto = 'obesidad II'
  } else {
    categoria = 'obes'
    texto = 'obesidad III'
  }
  return { valor: Math.round(imc * 10) / 10, categoria, texto }
}

/** Igual a `_ini` de `openConsultation()`, index.html:4878. */
export function inicialesPaciente(nombre: string | null | undefined): string {
  return (nombre || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** Un paso de la trazabilidad de una cita: qué pasó y cuándo. */
export interface PasoCita {
  texto: string
  cuando: string
}

/**
 * Trazabilidad de una cita para la historia clínica, con las marcas de tiempo
 * que la agenda ya guarda en `appointments` (no hace falta leer `audit_log`):
 * se agendó → llegó → entró a la consulta → se atendió, o se anuló.
 */
export function pasosCita(c: {
  created_at: string
  arrived_at: string | null
  attended_at: string | null
  closed_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
}): PasoCita[] {
  const pasos: PasoCita[] = [{ texto: 'Se agendó', cuando: c.created_at }]
  if (c.arrived_at) pasos.push({ texto: 'Llegó', cuando: c.arrived_at })
  if (c.attended_at) pasos.push({ texto: 'Entró a la consulta', cuando: c.attended_at })
  if (c.closed_at) pasos.push({ texto: 'Se atendió', cuando: c.closed_at })
  if (c.cancelled_at) pasos.push({ texto: 'Se anuló' + (c.cancel_reason ? ' (' + c.cancel_reason + ')' : ''), cuando: c.cancelled_at })
  return pasos
}
