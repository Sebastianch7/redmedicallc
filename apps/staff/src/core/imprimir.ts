/**
 * Vuelca el HTML de una hoja en `#print-area` y dispara la impresión del
 * navegador — igual al patrón repetido `$('print-area').innerHTML=...;
 * window.print();` de index.html (`printERSummary()`/`printAltaCompletaER()`
 * y otros que también imprimen). Mismo mecanismo que `imprimirEnPapel()` de
 * `apps/portal` pero apuntado a `#print-area` (el id que usa `index.html`,
 * distinto de `#papel` en `portal.html`).
 */
export function imprimirEnPapel(html: string): void {
  const area = document.getElementById('print-area')
  if (!area) return
  area.innerHTML = html
  window.print()
}
