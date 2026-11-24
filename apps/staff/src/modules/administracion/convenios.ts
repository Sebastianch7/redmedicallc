/**
 * "Convenios y tarifas por previsión": qué hay que escribir en la base para
 * pasar de lo guardado a lo que quedó en pantalla. Puro, para probarlo sin la base.
 */

export interface Prevision {
  codigo: string
  nombre: string
  tipo: 'particular' | 'publica' | 'privada' | string
  country_code: string | null
}

export interface ConvenioGuardado {
  prevision: string
  activo: boolean
}

export interface TarifaGuardada {
  id: string
  prevision: string
  professional_id: string | null
  precio: number
  moneda: string
}

/** Una fila de la pantalla: una previsión, con su convenio y su tarifa (de la clínica y, opcional, por profesional). */
export interface FilaConvenio {
  prevision: string
  convenio: boolean
  /** Texto del input: vacío = sin tarifa (se cobra el particular). */
  tarifa: string
  /** professional_id → texto del input. */
  porProfesional: Record<string, string>
}

export interface CambiosConvenios {
  convenios: Array<{ prevision: string; activo: boolean }>
  insertar: Array<{ prevision: string; professional_id: string | null; precio: number; moneda: string }>
  actualizar: Array<{ id: string; precio: number; moneda: string }>
  borrar: string[]
  errores: string[]
}

export function precioValido(texto: string): number | null {
  const t = texto.trim().replace(',', '.')
  if (!t) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN
}

/** Arma las filas desde lo guardado. */
export function filasDesde(previsiones: Prevision[], convenios: ConvenioGuardado[], tarifas: TarifaGuardada[]): FilaConvenio[] {
  return previsiones
    .filter((p) => p.tipo !== 'particular')
    .map((p) => {
      const delaClinica = tarifas.find((t) => t.prevision === p.codigo && !t.professional_id)
      const porProfesional: Record<string, string> = {}
      for (const t of tarifas) if (t.prevision === p.codigo && t.professional_id) porProfesional[t.professional_id] = String(t.precio)
      return {
        prevision: p.codigo,
        convenio: !!convenios.find((c) => c.prevision === p.codigo && c.activo),
        tarifa: delaClinica ? String(delaClinica.precio) : '',
        porProfesional,
      }
    })
}

/** Lo que hay que escribir para que la base quede como la pantalla. */
export function cambiosParaGuardar(
  filas: FilaConvenio[],
  convenios: ConvenioGuardado[],
  tarifas: TarifaGuardada[],
  moneda: string,
  nombre: (codigo: string) => string = (c) => c
): CambiosConvenios {
  const r: CambiosConvenios = { convenios: [], insertar: [], actualizar: [], borrar: [], errores: [] }
  for (const f of filas) {
    const antes = convenios.find((c) => c.prevision === f.prevision)
    if (f.convenio !== !!antes?.activo) r.convenios.push({ prevision: f.prevision, activo: f.convenio })

    const destino: Array<[string | null, string]> = [[null, f.tarifa], ...Object.entries(f.porProfesional)]
    for (const [prof, texto] of destino) {
      const guardada = tarifas.find((t) => t.prevision === f.prevision && (t.professional_id || null) === prof)
      const precio = precioValido(texto)
      if (Number.isNaN(precio)) {
        r.errores.push(`${nombre(f.prevision)}: "${texto}" no es un monto válido.`)
        continue
      }
      if (precio === null) {
        if (guardada) r.borrar.push(guardada.id)
      } else if (!guardada) {
        r.insertar.push({ prevision: f.prevision, professional_id: prof, precio, moneda })
      } else if (Number(guardada.precio) !== precio || guardada.moneda !== moneda) {
        r.actualizar.push({ id: guardada.id, precio, moneda })
      }
    }
  }
  return r
}
