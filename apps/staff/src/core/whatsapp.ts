import { sb } from './supabase'
import { useEstadoStaff } from './estado'
import { prefijoTelefono } from './pais'

/**
 * Igual a `waPhone()` de index.html:4465, pero con el indicativo del país de
 * la clínica en vez de 58 fijo (el original era solo para Venezuela). Misma
 * regla que `recordatorios_encolar()` en la base, más el caso del número
 * guardado con "+" (extranjero), que no se toca.
 */
export function waPhone(raw: string | null | undefined, prefijo: string = prefijoTelefono()): string {
  const d = (raw || '').replace(/\D/g, '')
  if (!d) return ''
  // guardado con su indicativo ("+1 305…", `CampoTelefono`): puede ser de otro país, se respeta tal cual
  if ((raw || '').trim().startsWith('+')) return d
  if (d.startsWith(prefijo)) return d
  if (d.startsWith('0')) return prefijo + d.slice(1)
  if (d.length === 10) return prefijo + d
  return d
}

/** Igual a `waOpen()` de index.html:4467: abre WhatsApp con un saludo genérico de la clínica. */
export function waOpen(phoneRaw: string | null | undefined): void {
  const ph = waPhone(phoneRaw)
  if (!ph) return
  const { org } = useEstadoStaff()
  const msg = `Hola, le escribimos de ${org.value?.name || 'la clínica'}.`
  window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(msg), '_blank')
}

/**
 * Envío automático de WhatsApp vía Meta Cloud API — ver `PLAN_WHATSAPP_META.md`.
 * `encolarWhatsapp()` es el único punto de entrada para encolar una fila en
 * `notificaciones_salientes`; los puntos de encolado (§5 del plan) la llaman
 * después de su propia escritura exitosa, nunca antes ni en su lugar.
 */
export type PlantillaWhatsapp = 'recordatorio_cita' | 'cita_agendada' | 'resultado_listo' | 'pago_confirmado'

let cacheActivo: { orgId: string; activo: boolean } | null = null

/** ¿La organización actual tiene WhatsApp automático activo? Se cachea por sesión (no cambia en medio de una sesión de staff). */
export async function whatsappActivo(): Promise<boolean> {
  const { orgId } = useEstadoStaff()
  if (!orgId.value) return false
  if (cacheActivo && cacheActivo.orgId === orgId.value) return cacheActivo.activo
  const { data } = await sb.from('whatsapp_config').select('activo').eq('organization_id', orgId.value).maybeSingle()
  const activo = !!(data as { activo?: boolean } | null)?.activo
  cacheActivo = { orgId: orgId.value, activo }
  return activo
}

/**
 * Encola una fila en `notificaciones_salientes`. Nunca lanza — un fallo acá
 * no puede frenar la acción real (crear la cita, cargar el resultado), mismo
 * criterio fail-open que `createAuditLogger()` de `@redmedica/data-access`.
 */
export async function encolarWhatsapp(opts: {
  patientId: string
  plantilla: PlantillaWhatsapp
  variables: Record<string, string>
  telefono: string | null | undefined
}): Promise<void> {
  try {
    const activo = await whatsappActivo()
    if (!activo) return
    const ph = waPhone(opts.telefono)
    if (!ph) return
    const { orgId } = useEstadoStaff()
    if (!orgId.value) return
    await sb.from('notificaciones_salientes').insert({
      organization_id: orgId.value,
      canal: 'whatsapp',
      destinatario_tipo: 'patient',
      destinatario_id: opts.patientId,
      plantilla: opts.plantilla,
      variables: opts.variables,
      telefono_destino: ph,
    })
  } catch {
    /* fail-open: nunca frenar la acción real por esto */
  }
}

/**
 * Texto de respaldo para el fallback manual (`PLAN_WHATSAPP_META.md` §7,
 * pantalla "Avisos pendientes") — mismo texto que las plantillas aprobadas
 * en Meta (§6 del plan), reconstruido acá porque el cliente no tiene forma
 * de leer el texto real ya aprobado (eso solo lo sabe Meta).
 */
export function textoPlantillaWhatsapp(plantilla: string, variables: Record<string, string>): string {
  const v = (k: string, fallback = '') => variables[k] || fallback
  switch (plantilla) {
    case 'recordatorio_cita':
      return `Hola ${v('nombre')}, le recordamos su cita en ${v('clinica')}: ${v('fecha')} a las ${v('hora')}, con ${v('profesional', 'su profesional')}. Le pedimos llegar 10 minutos antes.`
    case 'cita_agendada':
      return `Hola ${v('nombre')}, su cita en ${v('clinica')} quedó agendada para el ${v('fecha')} a las ${v('hora')}, con ${v('profesional', 'su profesional')}.`
    case 'resultado_listo':
      return `Hola ${v('nombre')}, su resultado de ${v('examen')} ya está disponible en ${v('clinica')}. Puede consultarlo desde su portal de paciente o acercarse a la clínica a retirarlo.`
    case 'pago_confirmado':
      return `Hola ${v('nombre')}, confirmamos la recepción de su pago de ${v('monto')} ${v('moneda')} en ${v('clinica')}. Gracias por su preferencia.`
    default:
      return ''
  }
}

/**
 * Error de envío en palabras de la clínica. `notificaciones_salientes.error`
 * guarda el texto crudo que devuelve Meta (en inglés y técnico); ese se
 * muestra solo en la nota de desarrollo.
 */
export function errorWhatsappLegible(error: string | null | undefined): string {
  const e = (error || '').trim()
  if (!e) return 'No se pudo enviar.'
  if (/API access blocked/i.test(e)) return 'WhatsApp bloqueó la cuenta de envío de la clínica. Hasta que se revise, mandalo a mano.'
  if (/access token|OAuth|Session has expired/i.test(e)) return 'Se venció la conexión con WhatsApp. Hasta que se renueve, mandalo a mano.'
  if (/not in allowed list|131030/i.test(e)) return 'Ese número no está habilitado para recibir mensajes de esta cuenta.'
  if (/undeliverable|131026|not a valid WhatsApp|131021/i.test(e)) return 'El número no tiene WhatsApp o no se pudo entregar. Revisá el teléfono del paciente.'
  if (/no está aprobada/i.test(e)) return 'El mensaje todavía no está aprobado por WhatsApp. Mandalo a mano.'
  if (/rate limit|throughput|130429|131056/i.test(e)) return 'WhatsApp frenó los envíos por un rato; se vuelve a intentar solo.'
  if (/payment|131042/i.test(e)) return 'La cuenta de WhatsApp tiene un problema de facturación. Mandalo a mano.'
  return 'WhatsApp no aceptó el envío. Mandalo a mano.'
}
