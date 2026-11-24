/**
 * Forma tolerante de un médico en listados (mejores/nuevos/destacados/
 * resultados de búsqueda) — igual a los campos que medicos.html realmente
 * usa (`m.foto`, `m.puntaje`, etc., todos opcionales con fallback).
 */
export interface MedicoResumen {
  id: string
  nombre: string
  especialidad?: string | null
  clinica?: string | null
  ciudad?: string | null
  foto?: string | null
  puntaje?: number | null
  opiniones?: number | null
  bio?: string | null
  precio?: number | null
  moneda?: string | null
  destacado?: boolean
  atiende_online?: boolean
  /** Primer turno libre (14 días), solo en directorio_buscar y solo si atiende online. */
  proxima_disponibilidad?: string | null
}
