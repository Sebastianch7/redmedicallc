// Edge Function: crear-usuario
//
// Dirección (permiso `usuarios_gestionar`) crea la cuenta de alguien del
// equipo desde Usuarios → Personal, sin que esa persona tenga que registrarse
// con el código de la clínica.
//
// Crear un usuario de Auth exige la service role, que no puede estar en el
// navegador. Por eso:
//   1. Con la sesión de quien pide se comprueba el permiso (`mis_permisos`).
//   2. Con service role se crea la cuenta ya confirmada, con una contraseña
//      aleatoria y `app_metadata.debe_cambiar_clave = true` (el usuario no
//      puede tocar app_metadata: solo `cambiar-clave-inicial` la apaga). El
//      código de la clínica va en los metadatos: `handle_new_user` la deja
//      pendiente de esa clínica, igual que un registro con código.
//   3. Con la sesión de quien pide se llama a `aprobar_usuario`: la base vuelve
//      a validar permiso y rol, asigna la clínica y deja la auditoría.
//      Si falla, la cuenta recién creada se borra.
//   4. La contraseña temporal se manda por correo (Resend). Sin correo
//      configurado, o si el envío falla, se devuelve para mostrarla una sola
//      vez a quien creó la cuenta.
//
// Secretos opcionales para el correo:
//   RESEND_API_KEY    clave de https://resend.com
//   CORREO_REMITENTE  ej. "RedMédica <no-responder@redmedica.cl>" (dominio verificado en Resend)
//   STAFF_URL         dirección del staff para el enlace del correo (si falta, se usa el Origin del pedido)
//
// Desplegar con verificación de JWT (la de siempre):
//   supabase functions deploy crear-usuario --project-ref esdmwtxjvgmlnfszupuh --use-api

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

/** 14 caracteres sin los que se confunden al dictarlos (0/O, 1/l/I), con mayúscula, minúscula, número y símbolo. */
function claveAleatoria(): string {
  const grupos = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!#$%*+-?']
  const todos = grupos.join('')
  const azar = (n: number): number => {
    // Rechazo para no sesgar el módulo.
    const max = Math.floor(0x100000000 / n) * n
    const b = new Uint32Array(1)
    do crypto.getRandomValues(b)
    while (b[0] >= max)
    return b[0] % n
  }
  const c = grupos.map((g) => g[azar(g.length)])
  while (c.length < 14) c.push(todos[azar(todos.length)])
  for (let i = c.length - 1; i > 0; i--) {
    const j = azar(i + 1)
    ;[c[i], c[j]] = [c[j], c[i]]
  }
  return c.join('')
}

const escapar = (s: string): string => s.replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]!)

/** Manda la contraseña temporal. Devuelve el motivo si no se pudo (null = enviado). */
async function enviarCorreo(d: { para: string; nombre: string; clinica: string; clave: string; url: string }): Promise<string | null> {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  const remitente = Deno.env.get('CORREO_REMITENTE')
  if (!apiKey || !remitente) return 'El envío de correos todavía no está configurado.'
  const html = `
    <p>Hola ${escapar(d.nombre)}:</p>
    <p>${escapar(d.clinica)} te creó una cuenta en RedMédica.</p>
    <p>Correo: <b>${escapar(d.para)}</b><br>Contraseña temporal: <b style="font-family:monospace;font-size:16px">${escapar(d.clave)}</b></p>
    <p>Entrá en <a href="${escapar(d.url)}">${escapar(d.url)}</a>. Al entrar por primera vez el sistema te va a pedir que elijas una contraseña nueva.</p>
    <p>Si no esperabas este correo, avisale a la clínica.</p>`
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: remitente, to: [d.para], subject: `Tu cuenta en ${d.clinica}`, html }),
    })
    if (r.ok) return null
    console.error('[crear-usuario] resend', r.status, await r.text())
    return 'No se pudo enviar el correo.'
  } catch (e) {
    console.error('[crear-usuario] resend', e)
    return 'No se pudo enviar el correo.'
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return fallo('Método no permitido.', 405)

  const auth = req.headers.get('authorization') || ''
  if (!auth.toLowerCase().startsWith('bearer ')) return fallo('Sesión vencida. Volvé a entrar.', 401)

  let cuerpo: { nombre?: string; correo?: string; rol?: string }
  try {
    cuerpo = await req.json()
  } catch {
    return fallo('Pedido inválido.', 400)
  }
  const nombre = (cuerpo.nombre || '').trim()
  const correo = (cuerpo.correo || '').trim().toLowerCase()
  const rol = (cuerpo.rol || '').trim()
  if (nombre.length < 3) return fallo('Escribí el nombre completo.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return fallo('El correo no es válido.')
  if (!rol) return fallo('Elegí un rol.')

  const url = Deno.env.get('SUPABASE_URL')!
  const comoQuienPide = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  })
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

  // 1. Quién pide y si puede gestionar personal
  const { data: u, error: eU } = await comoQuienPide.auth.getUser()
  if (eU || !u.user) return fallo('Sesión vencida. Volvé a entrar.', 401)
  const { data: permisos } = await comoQuienPide.rpc('mis_permisos')
  if (!((permisos as string[] | null) ?? []).includes('usuarios_gestionar')) {
    return fallo('Solo quien gestiona el personal puede crear usuarios.', 403)
  }
  const { data: perfil } = await admin.from('profiles').select('organization_id').eq('id', u.user.id).maybeSingle()
  if (!perfil?.organization_id) return fallo('Tu cuenta no tiene clínica.', 403)
  const { data: clinica } = await admin.from('organizations').select('name, join_code').eq('id', perfil.organization_id).maybeSingle()
  if (!clinica?.join_code) return fallo('La clínica no tiene código para sumar personal.')
  const { data: rolOk } = await admin.from('roles').select('clave').eq('organization_id', perfil.organization_id).eq('clave', rol).maybeSingle()
  if (!rolOk) return fallo('Ese rol no existe en la clínica.')

  // 2. La cuenta, ya confirmada, con contraseña aleatoria y pendiente de esta clínica
  const clave = claveAleatoria()
  const { data: nuevo, error: eN } = await admin.auth.admin.createUser({
    email: correo,
    password: clave,
    email_confirm: true,
    user_metadata: { full_name: nombre, join_code: clinica.join_code, role: rol },
    app_metadata: { debe_cambiar_clave: true },
  })
  if (eN || !nuevo.user) {
    const m = (eN?.message || '').toLowerCase()
    if (m.includes('already') || m.includes('registered') || m.includes('exists')) return fallo('Ya existe una cuenta con ese correo.')
    console.error('[crear-usuario] createUser', eN?.message)
    return fallo('No se pudo crear la cuenta.')
  }

  // 3. Acceso a la clínica con el rol elegido (la base valida y audita)
  const { data: ap, error: eA } = await comoQuienPide.rpc('aprobar_usuario', { p_user: nuevo.user.id, p_role: rol })
  const res = ap as { ok?: boolean; error?: string } | null
  if (eA || !res?.ok) {
    await admin.auth.admin.deleteUser(nuevo.user.id)
    return fallo(res?.error || 'No se pudo dar acceso. La cuenta no se creó.')
  }

  // 4. Contraseña temporal por correo; si no se puede, se muestra una sola vez
  const staffUrl = Deno.env.get('STAFF_URL') || req.headers.get('origin') || ''
  const motivo = await enviarCorreo({ para: correo, nombre, clinica: clinica.name || 'Tu clínica', clave, url: staffUrl })
  if (motivo) return responder({ ok: true, id: nuevo.user.id, enviado: false, motivo, clave })
  return responder({ ok: true, id: nuevo.user.id, enviado: true })
})
