import { fecha } from './fecha'

/** Igual a `cuandoRelativo()` en portal.html:665-672. */
export function cuandoRelativo(f: string | Date | number): string {
  const d = new Date(f)
  const h = new Date()
  const dias = Math.round((d.getTime() - h.getTime()) / 86400000)
  if (dias === 0) return 'hoy'
  if (dias === 1) return 'mañana'
  if (dias > 1 && dias < 7) return `en ${dias} días`
  return fecha(f)
}
