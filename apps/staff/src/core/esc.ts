/**
 * Igual a `esc()` de index.html:1771. La mayoría de las vistas de esta app
 * usan el binding automático de Vue (`{{ }}`), que ya escapa — esto hace
 * falta solo donde se arma HTML crudo para `innerHTML` (las hojas de
 * impresión de `core/imprimir.ts`/`modules/urgencia/impresionER.ts`), igual
 * que en el original.
 */
export function esc(s: unknown): string {
  return String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  )
}
