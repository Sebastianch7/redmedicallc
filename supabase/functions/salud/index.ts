// Edge Function: salud
//
// Chequeo para el monitor externo (UptimeRobot / Better Stack): ALCANCE_MVP.md
// Prueba 3.7, "se simula una caída y la alerta llega antes de cinco minutos".
// 200 = todo bien; 503 = algo falla (o la base no contesta en 8 s). El cuerpo
// solo dice qué componente falla, nunca datos de nadie. La lógica está en la
// base: privado.salud() (supabase/_respaldo_salud/2026-10-09).
//
// Desplegar con --no-verify-jwt (el monitor no tiene sesión):
//   supabase functions deploy salud --project-ref esdmwtxjvgmlnfszupuh --no-verify-jwt --use-api

import { createClient } from 'jsr:@supabase/supabase-js@2'

const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 })
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

  let cuerpo: Record<string, unknown>
  try {
    const consulta = sb.rpc('salud_sistema')
    const limite = new Promise<never>((_, rechazar) => setTimeout(() => rechazar(new Error('la base no contestó en 8 s')), 8000))
    const { data, error } = await Promise.race([consulta, limite])
    if (error) throw new Error(error.message)
    cuerpo = data as Record<string, unknown>
  } catch (e) {
    console.error('[salud]', e instanceof Error ? e.message : e)
    cuerpo = { estado: 'falla', base: 'falla', revisado_at: new Date().toISOString() }
  }
  const codigo = cuerpo.estado === 'ok' ? 200 : 503
  return new Response(req.method === 'HEAD' ? null : JSON.stringify(cuerpo), { status: codigo, headers: HEADERS })
})
