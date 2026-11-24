import { esc } from './esc'

/**
 * Los términos vienen de la base con un formato muy simple: `##` para
 * títulos, `**` para negrita y `-` para viñetas. Igual a `textoATexto()` de
 * portal.html:759-776 — se arma en HTML ya escapado.
 */
export function terminosAHtml(t: string | null | undefined): string {
  const lineas = String(t || '').split('\n')
  let html = ''
  let lista = false
  const negrita = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  for (const l of lineas) {
    const L = l.trim()
    if (L.startsWith('- ')) {
      if (!lista) {
        html += '<ul style="margin:.4rem 0 .9rem 1.1rem;padding:0">'
        lista = true
      }
      html += '<li style="margin-bottom:.35rem">' + negrita(L.slice(2)) + '</li>'
      continue
    }
    if (lista) {
      html += '</ul>'
      lista = false
    }
    if (!L) continue
    if (L.startsWith('## '))
      html += '<h3 style="font-size:1rem;margin:1.3rem 0 .5rem;color:var(--azul,#0f4d3d)">' + esc(L.slice(3)) + '</h3>'
    else html += '<p style="margin:0 0 .8rem;line-height:1.6">' + negrita(L) + '</p>'
  }
  if (lista) html += '</ul>'
  return html
}
