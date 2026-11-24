// Edge Function: pago-flow
//
// Pasarela de pago con Flow (ALCANCE_MVP.md cap. 8: "Flow, con redirección al checkout alojado": la tarjeta nunca pasa por
// nuestros servidores). La lógica de negocio está en la base (supabase/_respaldo_pasarela_flow/2026-10-20):
//   pago_online_iniciar  → valida y calcula el monto en el servidor (con la sesión del paciente)
//   pago_online_token    → guarda el token de Flow (clave de servicio)
//   pago_online_resultado → aplica el resultado, idempotente y en una transacción (clave de servicio)
//
// Rutas (?accion=):
//   estado     GET   ¿está configurada? → { configurada, ambiente }
//   crear      POST  { concepto: 'plan_paciente' | 'teleconsulta', plan?, cita_id? } con la sesión del paciente → { url }
//   confirmar  POST  Flow avisa (server-to-server, form "token"). Se consulta el estado real a Flow y se aplica.
//   retorno    POST  Flow devuelve al navegador (form "token"). Se aplica igual (por si el aviso llega tarde) y se
//                    redirige al portal con ?pago=confirmado|rechazado|pendiente.
//
// Secretos: FLOW_API_KEY, FLOW_SECRET_KEY, FLOW_API_URL (por defecto el sandbox), PORTAL_URL (a dónde vuelve el paciente).
// Desplegar con --no-verify-jwt (Flow no manda sesión; "crear" valida la del paciente con la base):
//   supabase functions deploy pago-flow --project-ref esdmwtxjvgmlnfszupuh --no-verify-jwt --use-api

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { CORS_HEADERS } from '../_shared/cors.ts'
import { crearPago, estadoPago, type FlowConfig } from './flow.ts'

const JSON_HEADERS = { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
const SANDBOX = 'https://sandbox.flow.cl/api'

function json(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: JSON_HEADERS })
}

function config(): FlowConfig | null {
  const apiKey = Deno.env.get('FLOW_API_KEY')
  const secretKey = Deno.env.get('FLOW_SECRET_KEY')
  if (!apiKey || !secretKey) return null
  return { apiKey, secretKey, apiUrl: (Deno.env.get('FLOW_API_URL') || SANDBOX).replace(/\/$/, '') }
}

function servicio() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
}

async function tokenDelAviso(req: Request): Promise<string | null> {
  const url = new URL(req.url)
  if (url.searchParams.get('token')) return url.searchParams.get('token')
  const tipo = req.headers.get('content-type') || ''
  if (tipo.includes('application/x-www-form-urlencoded') || tipo.includes('multipart/form-data')) {
    const f = await req.formData().catch(() => null)
    const t = f?.get('token')
    return typeof t === 'string' ? t : null
  }
  if (tipo.includes('application/json')) {
    const j = await req.json().catch(() => null)
    return typeof j?.token === 'string' ? j.token : null
  }
  return null
}

/** Pregunta a Flow el estado real del pago y lo aplica en la base. Lo usan el aviso y la vuelta del navegador. */
async function aplicar(cfg: FlowConfig, token: string): Promise<{ estado: string; concepto?: string; cita_id?: string | null }> {
  const st = await estadoPago(cfg, token)
  const { data, error } = await servicio().rpc('pago_online_resultado', { p_token: token, p_estado_flow: st.status, p_respuesta: st })
  if (error) throw new Error(error.message)
  const r = data as { ok?: boolean; error?: string; estado?: string; concepto?: string; cita_id?: string | null }
  if (!r?.ok) throw new Error(r?.error || 'No se pudo aplicar el resultado')
  return { estado: r.estado || 'iniciado', concepto: r.concepto, cita_id: r.cita_id }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS })
  const url = new URL(req.url)
  const accion = url.searchParams.get('accion') || ''
  const cfg = config()

  try {
    if (accion === 'estado') {
      return json({ configurada: !!cfg, ambiente: cfg ? (cfg.apiUrl.includes('sandbox') ? 'sandbox' : 'produccion') : null })
    }

    if (accion === 'crear') {
      if (req.method !== 'POST') return json({ ok: false, error: 'Método no permitido' }, 405)
      if (!cfg) return json({ ok: false, error: 'El pago en línea todavía no está habilitado. Pagá con transferencia.', manual: true }, 503)
      const auth = req.headers.get('authorization') || ''
      if (!auth.toLowerCase().startsWith('bearer ')) return json({ ok: false, error: 'Hace falta iniciar sesión.' }, 401)
      const b = await req.json().catch(() => ({}))
      // La base valida con la sesión del paciente y calcula el monto: nunca se usa un monto que mande la app.
      const delPaciente = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
        auth: { persistSession: false },
        global: { headers: { Authorization: auth } },
      })
      const { data, error } = await delPaciente.rpc('pago_online_iniciar', {
        p_concepto: String(b.concepto || ''),
        p_appointment: b.cita_id || null,
        p_plan: b.plan || null,
      })
      if (error) return json({ ok: false, error: error.message }, 400)
      const ini = data as { ok: boolean; error?: string; manual?: boolean; pago_id: string; monto: number; asunto: string; email: string }
      if (!ini?.ok) return json(ini, 400)

      const base = `${Deno.env.get('SUPABASE_URL')}/functions/v1/pago-flow`
      const fp = await crearPago(cfg, {
        commerceOrder: ini.pago_id,
        subject: ini.asunto,
        currency: 'CLP',
        amount: ini.monto,
        email: ini.email,
        urlConfirmation: `${base}?accion=confirmar`,
        urlReturn: `${base}?accion=retorno`,
      })
      const { error: eTok } = await servicio().rpc('pago_online_token', { p_pago: ini.pago_id, p_token: fp.token, p_orden: String(fp.flowOrder) })
      if (eTok) throw new Error(eTok.message)
      return json({ ok: true, url: `${fp.url}?token=${encodeURIComponent(fp.token)}` })
    }

    if (accion === 'confirmar') {
      // Flow reintenta si no respondemos 200: se responde 200 incluso si ya estaba procesado (la base es idempotente).
      if (!cfg) return new Response('Pasarela no configurada', { status: 503 })
      const token = await tokenDelAviso(req)
      if (!token) return new Response('Falta token', { status: 400 })
      const r = await aplicar(cfg, token)
      console.log('[pago-flow] confirmar', token.slice(0, 8), r.estado)
      return new Response('OK', { status: 200 })
    }

    if (accion === 'retorno') {
      const portal = (Deno.env.get('PORTAL_URL') || 'http://localhost:8082/').replace(/\/?$/, '/')
      const token = await tokenDelAviso(req)
      let estado = 'pendiente'
      let concepto = ''
      if (cfg && token) {
        try {
          const r = await aplicar(cfg, token)
          estado = r.estado === 'confirmado' ? 'confirmado' : r.estado === 'rechazado' || r.estado === 'anulado' ? 'rechazado' : 'pendiente'
          concepto = r.concepto || ''
        } catch (e) {
          console.error('[pago-flow] retorno', e instanceof Error ? e.message : e)
        }
      }
      const destino = `${portal}?pago=${estado}${concepto ? `&concepto=${encodeURIComponent(concepto)}` : ''}`
      return new Response(null, { status: 303, headers: { Location: destino, 'Cache-Control': 'no-store' } })
    }

    return json({ ok: false, error: 'Acción desconocida' }, 404)
  } catch (e) {
    console.error('[pago-flow]', accion, e instanceof Error ? e.message : e)
    return json({ ok: false, error: 'No pudimos conectar con la pasarela. Probá de nuevo en un rato.' }, 502)
  }
})
