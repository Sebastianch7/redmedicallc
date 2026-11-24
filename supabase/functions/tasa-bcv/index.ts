// Edge Function: tasa-bcv — toma la tasa oficial del BCV y la registra (2026-10-22, Néstor: "la tasa es la del BCV").
//
// La corre pg_cron tres veces por día (el BCV publica a la tarde la tasa del día hábil siguiente). Lee bcv.org.ve; si
// la web no responde, usa ve.dolarapi.com (republica la misma tasa oficial). La registra con tasa_registrar_bcv, que es
// idempotente y NUNCA pisa una corrección manual de la administración (Staff → Plataforma → Tasa).
// Si la lectura difiere más de 30% de la última, no se registra: queda para revisar a mano.
//
// Sin parámetros. Con verificación de JWT (la llama el cron con la clave de servicio):
//   supabase functions deploy tasa-bcv --project-ref esdmwtxjvgmlnfszupuh --use-api

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { esCreible, leerDolarApi, leerPortadaBcv, type TasaLeida } from './bcv.ts'

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: JSON_HEADERS })

async function conTiempo(url: string, ms = 15000): Promise<Response> {
  const c = new AbortController()
  const t = setTimeout(() => c.abort(), ms)
  try {
    return await fetch(url, { signal: c.signal, headers: { 'User-Agent': 'RedMedica/1.0 (tasa oficial)' } })
  } finally {
    clearTimeout(t)
  }
}

async function leer(): Promise<{ leida: TasaLeida | null; errores: string[] }> {
  const errores: string[] = []
  try {
    const r = await conTiempo('https://www.bcv.org.ve/')
    const leida = r.ok ? leerPortadaBcv(await r.text()) : null
    if (leida) return { leida, errores }
    errores.push(`bcv.org.ve: ${r.ok ? 'no se encontró la tasa en la página' : `HTTP ${r.status}`}`)
  } catch (e) {
    errores.push(`bcv.org.ve: ${e instanceof Error ? e.message : e}`)
  }
  try {
    const r = await conTiempo('https://ve.dolarapi.com/v1/dolares/oficial')
    const leida = r.ok ? leerDolarApi(await r.json()) : null
    if (leida) return { leida, errores }
    errores.push(`ve.dolarapi.com: ${r.ok ? 'respuesta inesperada' : `HTTP ${r.status}`}`)
  } catch (e) {
    errores.push(`ve.dolarapi.com: ${e instanceof Error ? e.message : e}`)
  }
  return { leida: null, errores }
}

Deno.serve(async () => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const { leida, errores } = await leer()
  if (!leida) {
    console.error('[tasa-bcv] sin tasa', errores.join(' | '))
    return json({ ok: false, error: 'No se pudo leer la tasa', detalle: errores }, 502)
  }

  const { data: ultima } = await sb.from('tasas_cambio').select('tasa, fecha').eq('moneda', 'VES').order('fecha', { ascending: false }).limit(1).maybeSingle()
  const anterior = ultima ? Number(ultima.tasa) : null
  if (!esCreible(leida.tasa, anterior)) {
    console.error('[tasa-bcv] lectura no creíble', leida, 'anterior', anterior)
    return json({ ok: false, error: 'La tasa leída difiere más de 30% de la última: no se registró. Revisar a mano.', leida, anterior }, 409)
  }

  const { data, error } = await sb.rpc('tasa_registrar_bcv', { p_fecha: leida.fecha, p_tasa: leida.tasa, p_moneda: 'VES' })
  if (error) {
    console.error('[tasa-bcv] base', error.message)
    return json({ ok: false, error: error.message }, 500)
  }
  console.log('[tasa-bcv]', leida.fuente, leida.fecha, leida.tasa, errores.length ? `(respaldo: ${errores.join(' | ')})` : '')
  return json({ ok: true, ...leida, registrada: data, avisos: errores })
})
