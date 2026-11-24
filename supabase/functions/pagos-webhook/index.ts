// Edge Function: pagos-webhook — el webhook GENÉRICO de pasarelas (2026-10-22).
//
// POST /functions/v1/pagos-webhook?proveedor=<flow|stripe|…>
//
// El adaptador de cada pasarela verifica el aviso y lo normaliza (adaptadores.ts); la base lo aplica con
// pago_pasarela_resultado, que es idempotente dos veces (mismo evento → una sola vez; mismo pago → un solo cambio de
// estado) y compara el monto informado con el que calculó el servidor. Hoy no hay ninguna pasarela activa (Flow quedó
// congelada; Stripe en evaluación): sin los secretos de una pasarela, responde 503 y no toca nada.
//
// Respuestas pensadas para los reintentos de las pasarelas: 200 si se aplicó o ya estaba aplicado (no reintentar),
// 400 si la firma no vale (no reintentar), 500 si falló la base (reintentar).
//
// Desplegar con --no-verify-jwt (las pasarelas no mandan sesión; la autenticidad la da la firma o la consulta):
//   supabase functions deploy pagos-webhook --project-ref esdmwtxjvgmlnfszupuh --no-verify-jwt --use-api

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { ADAPTADORES, FirmaInvalida } from './adaptadores.ts'

function texto(cuerpo: string, status: number): Response {
  return new Response(cuerpo, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return texto('Método no permitido', 405)
  const proveedor = new URL(req.url).searchParams.get('proveedor') || ''
  const adaptador = ADAPTADORES[proveedor]
  if (!adaptador) return texto('Pasarela desconocida', 404)
  if (!adaptador.configurado()) return texto('Pasarela no configurada', 503)

  const cuerpo = await req.text()
  let evento
  try {
    evento = await adaptador.interpretar(cuerpo, req)
  } catch (e) {
    if (e instanceof FirmaInvalida) return texto('Firma inválida', 400)
    console.error('[pagos-webhook]', proveedor, 'interpretar', e instanceof Error ? e.message : e)
    return texto('No se pudo verificar el aviso', 502)
  }
  if (!evento) return texto('Ignorado', 200)

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { data, error } = await sb.rpc('pago_pasarela_resultado', {
    p_proveedor: proveedor,
    p_evento_id: evento.evento_id,
    p_token: evento.token,
    p_estado: evento.estado,
    p_monto: evento.monto ?? null,
    p_moneda: evento.moneda ?? null,
    p_respuesta: evento.payload as Record<string, unknown>,
  })
  if (error) {
    console.error('[pagos-webhook]', proveedor, 'base', error.message)
    return texto('Error al aplicar', 500)
  }
  const r = data as { ok?: boolean; error?: string; estado?: string; ya_procesado?: boolean }
  console.log('[pagos-webhook]', proveedor, evento.evento_id.slice(0, 24), r?.estado, r?.ya_procesado ? '(repetido)' : '')
  // "No hay un pago con ese token": 200 igual, para que la pasarela no reintente algo que nunca va a existir.
  return texto(r?.ok ? 'OK' : `Ignorado: ${r?.error || ''}`, 200)
})
