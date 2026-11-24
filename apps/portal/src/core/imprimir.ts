import { esc } from './esc'
import type { ClinicaInfo } from './estado'

/**
 * Membrete compartido por todo lo que se imprime — igual al bloque `.memb`
 * repetido en `imprimir()`/`imprimirCert()` de portal.html:1813-1814,1840-1841.
 */
export function membreteHtml(clinica: ClinicaInfo): string {
  return `<div class="memb"><h2>${esc(clinica.nombre)}</h2>
    <div>${esc(clinica.direccion || '')} ${clinica.telefono ? '· ' + esc(clinica.telefono) : ''}</div></div>`
}

/**
 * Vuelca el HTML de una hoja en `#papel` y dispara la impresión del
 * navegador — igual al patrón repetido `$('papel').innerHTML=...;
 * window.print();` de portal.html (`imprimir()`/`imprimirCert()`, y más
 * adelante otros módulos que también imprimen).
 */
export function imprimirEnPapel(html: string): void {
  const papel = document.getElementById('papel')
  if (!papel) return
  papel.innerHTML = html
  window.print()
}
