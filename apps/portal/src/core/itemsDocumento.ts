/**
 * Lectura de los renglones de recetas y órdenes, sin importar quién las cargó.
 * Hay dos formatos en la base: el del staff (`medication`/`dose`/`instructions`
 * y `name` en órdenes — `saveRx()`/`saveExam()` del sistema clínico) y el de
 * los datos de ejemplo (`medicamento`/`dosis`/`frecuencia`/`duracion` y
 * `examen`). portal.html solo leía el segundo, así que las recetas y órdenes
 * emitidas desde el staff llegaban al portal sin el nombre del medicamento o
 * del examen (vínculo 3 del alcance) — corregido acá (2026-10-06).
 */
export interface RenglonReceta {
  medicamento?: string
  medication?: string
  nombre?: string
  name?: string
  dosis?: string
  dose?: string
  frecuencia?: string
  instructions?: string
  duracion?: string
}

export interface RenglonOrden {
  examen?: string
  nombre?: string
  name?: string
}

export function nombreMedicamento(m: RenglonReceta): string {
  return m.medicamento || m.medication || m.nombre || m.name || ''
}

export function dosisMedicamento(m: RenglonReceta): string {
  return m.dosis || m.dose || ''
}

/** "Frecuencia" del formato de ejemplo, o las indicaciones libres del staff ("c/8h por 5 días"). */
export function frecuenciaMedicamento(m: RenglonReceta): string {
  return m.frecuencia || m.instructions || ''
}

export function nombreExamen(x: RenglonOrden): string {
  return x.examen || x.nombre || x.name || ''
}
