/**
 * Baja un `.txt` armado en el navegador — igual al patrón repetido en
 * `bajarSeleccion()`/`descargarHistoria()` de portal.html (Blob + link
 * temporal + click programático).
 */
export function descargarTexto(nombreArchivo: string, texto: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
