import { sb } from './supabase'

/**
 * Abre el comprobante de un pago. Los nuevos están en el bucket privado `comprobantes` (se guarda la ruta, no una URL):
 * se pide un enlace firmado de 5 minutos, que solo se entrega a quien puede ver ese pago (política del bucket). Los
 * viejos podían ser una URL completa: se abren tal cual.
 */
export async function abrirComprobante(ruta: string): Promise<string | null> {
  if (/^https?:\/\//.test(ruta)) {
    window.open(ruta, '_blank', 'noopener')
    return null
  }
  // La pestaña se abre ANTES de esperar la firma: si se abre después, el navegador la toma como emergente y la bloquea.
  const pestana = window.open('', '_blank')
  const { data, error } = await sb.storage.from('comprobantes').createSignedUrl(ruta, 300)
  if (error || !data?.signedUrl) {
    pestana?.close()
    return 'No se pudo abrir el comprobante (¿tenés permiso para ver este pago?).'
  }
  if (pestana) {
    pestana.opener = null
    pestana.location.href = data.signedUrl
  } else {
    window.location.assign(data.signedUrl)
  }
  return null
}
