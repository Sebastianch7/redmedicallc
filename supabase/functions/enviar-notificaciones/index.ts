// Edge Function: enviar-notificaciones
//
// Dispatcher de la cola `notificaciones_salientes` — disparado por un cron de
// Supabase (Database Webhooks/Scheduled Functions, cada 1-2 min). Reclama
// filas pendientes con `notificaciones_reclamar()` (FOR UPDATE SKIP LOCKED,
// evita doble envío si una corrida todavía no terminó) y las despacha contra
// la Graph API de Meta. Ver PLAN_WHATSAPP_META.md §4.1 para el diseño
// completo — este archivo es la implementación literal de ese pseudocódigo.
//
// No probado contra la API real de Meta todavía (no hay cuenta de
// desarrollador configurada en esta sesión) — sí puede probarse hoy con el
// número de prueba gratuito que Meta entrega a cualquier cuenta de
// desarrollador (§9/§10 del plan), configurando los secrets de abajo.
//
// Secrets requeridos (Supabase Dashboard → Edge Functions → Secrets):
//   META_WA_ACCESS_TOKEN   token permanente del System User (Tech Provider)
//   META_WA_API_VERSION    ej. "v21.0"
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ya están disponibles por default.

import { createClient } from 'jsr:@supabase/supabase-js@2'

interface NotificacionSaliente {
  id: string
  organization_id: string
  plantilla: string
  variables: Record<string, string>
  telefono_destino: string | null
  intentos: number
}

interface WhatsappConfigRow {
  phone_number_id: string
  activo: boolean
}

interface PlantillaRow {
  nombre_meta: string
  idioma: string
  orden_parametros: string[]
}

// Errores de Meta que indican un problema permanente — reintentar no cambia
// el resultado (número sin WhatsApp, plantilla no existe/no aprobada,
// parámetro inválido, no hay ventana de servicio abierta).
const CODIGOS_NO_REINTENTABLES = new Set([131026, 132001, 132000, 131047])

// Backoff creciente por intento (minutos) — PLAN_WHATSAPP_META.md §0/§4.1.
const BACKOFF_MIN = [2, 5, 15, 60, 240]
const MAX_INTENTOS = 5

const META_API_VERSION = Deno.env.get('META_WA_API_VERSION') || 'v21.0'
const META_ACCESS_TOKEN = Deno.env.get('META_WA_ACCESS_TOKEN') || ''

function sbAdmin() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
}

async function despacharUna(sb: ReturnType<typeof sbAdmin>, fila: NotificacionSaliente): Promise<'enviado' | 'fallido' | 'reintento'> {
  const marcarFallido = async (error: string) => {
    await sb.from('notificaciones_salientes').update({ estado: 'fallido', error }).eq('id', fila.id)
  }

  if (!fila.telefono_destino) {
    await marcarFallido('Sin teléfono de destino')
    return 'fallido'
  }

  const { data: config } = await sb
    .from('whatsapp_config')
    .select('phone_number_id, activo')
    .eq('organization_id', fila.organization_id)
    .maybeSingle<WhatsappConfigRow>()
  if (!config || !config.activo) {
    await marcarFallido('whatsapp_config no configurada o inactiva para esta organización')
    return 'fallido'
  }

  const { data: plantilla } = await sb
    .from('whatsapp_plantillas')
    .select('nombre_meta, idioma, orden_parametros')
    .eq('organization_id', fila.organization_id)
    .eq('clave_interna', fila.plantilla)
    .eq('estado_aprobacion', 'aprobada')
    .maybeSingle<PlantillaRow>()
  if (!plantilla) {
    await marcarFallido(`Plantilla "${fila.plantilla}" no está aprobada para esta organización`)
    return 'fallido'
  }

  const parametros = plantilla.orden_parametros.map((clave) => fila.variables[clave] || '(sin dato)')

  const payload = {
    messaging_product: 'whatsapp',
    to: fila.telefono_destino,
    type: 'template',
    template: {
      name: plantilla.nombre_meta,
      language: { code: plantilla.idioma },
      components: [{ type: 'body', parameters: parametros.map((p) => ({ type: 'text', text: p })) }],
    },
  }

  const resp = await fetch(`https://graph.facebook.com/${META_API_VERSION}/${config.phone_number_id}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${META_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (resp.ok) {
    const data = await resp.json()
    const proveedorMensajeId = data?.messages?.[0]?.id ?? null
    await sb.from('notificaciones_salientes').update({ estado: 'enviado', proveedor_mensaje_id: proveedorMensajeId, enviado_at: new Date().toISOString() }).eq('id', fila.id)
    return 'enviado'
  }

  const errBody = await resp.json().catch(() => null)
  const codigo = errBody?.error?.code
  // Código, subcódigo y fbtrace_id: es lo que pide el soporte de Meta para revisar un bloqueo.
  const detalle = [codigo != null ? `código ${codigo}${errBody?.error?.error_subcode ? '/' + errBody.error.error_subcode : ''}` : null, errBody?.error?.fbtrace_id ? `fbtrace ${errBody.error.fbtrace_id}` : null]
    .filter(Boolean)
    .join(', ')
  const mensaje = (errBody?.error?.message || `HTTP ${resp.status}`) + (detalle ? ` (${detalle})` : '')

  if (codigo && CODIGOS_NO_REINTENTABLES.has(codigo)) {
    await marcarFallido(mensaje)
    return 'fallido'
  }

  const intentos = fila.intentos + 1
  if (intentos >= MAX_INTENTOS) {
    await sb.from('notificaciones_salientes').update({ estado: 'fallido', error: mensaje, intentos }).eq('id', fila.id)
    return 'fallido'
  }

  const backoffMin = BACKOFF_MIN[fila.intentos] ?? BACKOFF_MIN[BACKOFF_MIN.length - 1]
  const proximoIntento = new Date(Date.now() + backoffMin * 60_000).toISOString()
  await sb.from('notificaciones_salientes').update({ estado: 'pendiente', intentos, proximo_intento_at: proximoIntento, error: mensaje }).eq('id', fila.id)
  return 'reintento'
}

Deno.serve(async () => {
  const sb = sbAdmin()
  const { data: filas, error } = await sb.rpc('notificaciones_reclamar', { p_limite: 20 })
  if (error) {
    return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
  }

  const lista = (filas as NotificacionSaliente[]) || []
  let enviados = 0
  let fallidos = 0
  for (const fila of lista) {
    const resultado = await despacharUna(sb, fila)
    if (resultado === 'enviado') enviados++
    else if (resultado === 'fallido') fallidos++
  }

  return new Response(JSON.stringify({ procesados: lista.length, enviados, fallidos }), { headers: { 'Content-Type': 'application/json' } })
})
