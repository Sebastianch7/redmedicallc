// Edge Function: whatsapp-webhook
//
// Único endpoint HTTPS registrado en la Meta App para recibir verificación
// y eventos de WhatsApp (confirmaciones de entrega + mensajes entrantes del
// paciente). Ver PLAN_WHATSAPP_META.md §4.2 para el diseño completo.
//
// Se despliega con --no-verify-jwt (lo llama Meta, no un cliente de la app
// con sesión de Supabase) — ver README.md de esta carpeta.
//
// Secrets requeridos:
//   META_WA_APP_SECRET            valida la firma X-Hub-Signature-256
//   META_WA_WEBHOOK_VERIFY_TOKEN  string elegido por nosotros, para el
//                                 handshake GET inicial de Meta

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { CORS_HEADERS } from '../_shared/cors.ts'

const VERIFY_TOKEN = Deno.env.get('META_WA_WEBHOOK_VERIFY_TOKEN') || ''
const APP_SECRET = Deno.env.get('META_WA_APP_SECRET') || ''

function sbAdmin() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
}

async function firmaValida(bodyCrudo: string, headerFirma: string | null): Promise<boolean> {
  if (!headerFirma?.startsWith('sha256=')) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const firma = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(bodyCrudo))
  const hex = Array.from(new Uint8Array(firma))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  const esperado = 'sha256=' + hex
  // Comparación en tiempo constante (evita timing attack sobre la firma).
  if (esperado.length !== headerFirma.length) return false
  let diff = 0
  for (let i = 0; i < esperado.length; i++) diff |= esperado.charCodeAt(i) ^ headerFirma.charCodeAt(i)
  return diff === 0
}

interface MetaStatus {
  id: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  errors?: Array<{ title?: string }>
}

interface MetaMensajeEntrante {
  from: string
  id: string
  type?: string
  text?: { body?: string }
  // Respuesta a un botón de respuesta rápida de una plantilla (ej. los
  // botones "Confirmo asistencia"/"Necesito cancelar" de recordatorio_cita).
  // Meta manda esto en un mensaje aparte, con type:"button", no dentro de
  // `text` — sin este campo se pierde el contenido de la respuesta.
  button?: { text?: string; payload?: string }
}

/**
 * Igual criterio que el resto de este archivo: solo registro para que el
 * staff decida, nunca dispara una acción sola sobre la cita (PLAN_WHATSAPP_META.md
 * §2.4 y la decisión explícita al agregar los botones de recordatorio_cita).
 */
function textoDeMensaje(msg: MetaMensajeEntrante): string | null {
  if (msg.type === 'button' && msg.button?.text) return `Botón: ${msg.button.text}`
  return msg.text?.body || null
}

interface MetaValue {
  metadata?: { phone_number_id?: string }
  statuses?: MetaStatus[]
  messages?: MetaMensajeEntrante[]
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url)

  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode')
    const token = url.searchParams.get('hub.verify_token')
    const challenge = url.searchParams.get('hub.challenge')
    if (mode === 'subscribe' && token === VERIFY_TOKEN && challenge) {
      return new Response(challenge, { status: 200 })
    }
    return new Response('Forbidden', { status: 403 })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS })
  }

  const bodyCrudo = await req.text()
  const ok = await firmaValida(bodyCrudo, req.headers.get('x-hub-signature-256'))
  if (!ok) return new Response('Invalid signature', { status: 401 })

  // Responder rápido: Meta reintenta si no hay 200 en pocos segundos. El
  // trabajo real (queries) ya es liviano, pero no hacer nada pesado acá.
  const body = JSON.parse(bodyCrudo) as { entry?: Array<{ changes?: Array<{ value?: MetaValue }> }> }
  const sb = sbAdmin()

  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      const value = change.value
      if (!value) continue
      const phoneNumberId = value.metadata?.phone_number_id
      if (!phoneNumberId) continue

      const { data: config } = await sb.from('whatsapp_config').select('organization_id').eq('phone_number_id', phoneNumberId).maybeSingle<{ organization_id: string }>()
      const orgId = config?.organization_id
      if (!orgId) continue

      for (const status of value.statuses || []) {
        await sb
          .from('notificaciones_salientes')
          .update({
            estado_entrega: status.status,
            estado_entrega_at: new Date().toISOString(),
            ...(status.status === 'failed' ? { error: status.errors?.[0]?.title || 'Falló la entrega' } : {}),
          })
          .eq('proveedor_mensaje_id', status.id)
      }

      for (const msg of value.messages || []) {
        // Match best-effort: `msg.from` llega en formato internacional sin
        // "+" (ej. "584121234567"); `patients.phone` puede estar guardado
        // en formato local ("0412-1234567"). No hay normalización acá a
        // propósito — es un indicio para triage del staff, no una prueba de
        // identidad (PLAN_WHATSAPP_META.md §2.4). Si el match falla,
        // `patient_id` queda null y el staff lo revisa a mano.
        const { data: patient } = await sb.from('patients').select('id').eq('organization_id', orgId).eq('phone', msg.from).maybeSingle<{ id: string }>()
        await sb.from('whatsapp_mensajes_entrantes').insert({
          organization_id: orgId,
          telefono_origen: msg.from,
          wa_message_id: msg.id,
          texto: textoDeMensaje(msg),
          patient_id: patient?.id || null,
        })
      }
    }
  }

  return new Response('EVENT_RECEIVED', { status: 200 })
})
