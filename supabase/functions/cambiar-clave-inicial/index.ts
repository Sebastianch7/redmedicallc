// Edge Function: cambiar-clave-inicial
//
// Primer ingreso de una cuenta creada por Dirección (`crear-usuario`): la
// persona entra con la contraseña temporal y el staff no la deja pasar hasta
// que elija una nueva. Esta función cambia la contraseña y apaga
// `app_metadata.debe_cambiar_clave` en el mismo paso: como app_metadata solo
// se escribe con service role, nadie puede saltarse el cambio desde el
// navegador.
//
//   supabase functions deploy cambiar-clave-inicial --project-ref esdmwtxjvgmlnfszupuh --use-api

import { createClient } from 'jsr:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(cuerpo: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } })
}

const fallo = (error: string, status = 200) => responder({ ok: false, error }, status)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return fallo('Método no permitido.', 405)

  const auth = req.headers.get('authorization') || ''
  if (!auth.toLowerCase().startsWith('bearer ')) return fallo('Sesión vencida. Volvé a entrar.', 401)

  let clave = ''
  try {
    clave = String(((await req.json()) as { clave?: string }).clave || '')
  } catch {
    return fallo('Pedido inválido.', 400)
  }
  if (clave.length < 8) return fallo('La contraseña tiene que tener al menos 8 caracteres.')

  const url = Deno.env.get('SUPABASE_URL')!
  const comoQuienPide = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  })
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

  const { data: u, error: eU } = await comoQuienPide.auth.getUser()
  if (eU || !u.user) return fallo('Sesión vencida. Volvé a entrar.', 401)
  if (u.user.app_metadata?.debe_cambiar_clave !== true) return fallo('Tu cuenta no tiene un cambio de contraseña pendiente.')

  const { error } = await admin.auth.admin.updateUserById(u.user.id, {
    password: clave,
    app_metadata: { ...u.user.app_metadata, debe_cambiar_clave: false },
  })
  if (error) {
    const m = error.message.toLowerCase()
    if (m.includes('same') || m.includes('different')) return fallo('Elegí una contraseña distinta de la temporal.')
    if (m.includes('pwned') || m.includes('weak') || m.includes('leak') || m.includes('password')) {
      return fallo('Esa contraseña es muy débil o aparece en filtraciones conocidas. Elegí otra.')
    }
    console.error('[cambiar-clave-inicial]', error.message)
    return fallo('No se pudo cambiar la contraseña. Probá de nuevo.')
  }
  return responder({ ok: true })
})
