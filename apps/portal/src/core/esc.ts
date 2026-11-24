/**
 * Igual a `esc()` de portal.html:650. La mayoría de las vistas de esta app
 * usan el binding automático de Vue (`{{ }}`), que ya escapa — esto hace
 * falta solo donde se arma HTML crudo para `innerHTML` (la hoja de
 * impresión de `core/imprimir.ts`), igual que en el original.
 */
export function esc(s: unknown): string {
  return String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  )
}
