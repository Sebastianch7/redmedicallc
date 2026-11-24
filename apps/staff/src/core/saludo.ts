/** Títulos que suelen ir antes del nombre del profesional. */
const TITULOS = /^(dr|dra|doctor|doctora|lic|lcda|lcdo|enf|kine|klgo|klga|tm|sr|sra|srta|ing|psic|odont|mg|prof)\.?$/i

/**
 * Cómo saludar en la bienvenida: el primer nombre, y si el nombre empieza
 * con un título lo conserva ("Dra. Marisol Contreras" → "Dra. Marisol").
 * Antes se tomaba solo la primera palabra y quedaba "Buenos días, Dra.".
 */
export function nombreSaludo(nombreCompleto: string | null | undefined): string {
  const partes = (nombreCompleto || '').trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return 'bienvenido'
  if (TITULOS.test(partes[0])) return partes.length > 1 ? partes[0] + ' ' + partes[1] : partes[0]
  return partes[0]
}
