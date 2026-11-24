// Edge Function: api-v1
//
// API pública para terceros (web de una clínica, chatbot, aseguradora,
// call center): buscar profesionales, ver disponibilidad, reservar,
// consultar y cancelar. Diseño en PLAN_API_TERCEROS.md; contrato en
// apps/directorio/public/api-docs/openapi.yaml (la fuente única de la
// documentación, publicada con el directorio en /api-docs/).
//
// Toda la lógica vive en la base (privado.api_*, por el despachador
// public.api_v1, que solo service_role puede ejecutar). Acá solo se arma el
// HTTP: clave, rutas, errores, idempotencia y registro de cada llamada.
//
// Desplegar con --no-verify-jwt: los terceros no tienen sesión de Supabase,
// se autentican con su propia clave (Authorization: Bearer rm_live_… / rm_test_…).
//   supabase functions deploy api-v1 --project-ref esdmwtxjvgmlnfszupuh --no-verify-jwt

import { createClient } from 'jsr:@supabase/supabase-js@2'

const VERSION = '1.0.0'
const MAX_CUERPO = 16 * 1024

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-api-key, content-type, idempotency-key',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Expose-Headers': 'x-request-id',
}

type Respuesta = { http: number; [k: string]: unknown }

function sbAdmin() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
}

function json(codigo: number, cuerpo: unknown, idPedido: string): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: codigo,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'x-request-id': idPedido },
  })
}

function error(codigo: number, clave: string, mensaje: string, idPedido: string): Response {
  return json(codigo, { error: { codigo: clave, mensaje } }, idPedido)
}

/** Ruta relativa a la función: "/functions/v1/api-v1/citas/123" → ["citas", "123"]. */
function partes(url: URL): string[] {
  const p = url.pathname.split('/').filter(Boolean)
  const i = p.indexOf('api-v1')
  return i >= 0 ? p.slice(i + 1) : p
}

/** Qué acción del despachador corresponde a método + ruta, y con qué datos. */
function enrutar(metodo: string, r: string[], url: URL): { accion: string; datos: Record<string, unknown> } | null {
  const q = Object.fromEntries(url.searchParams)
  if (metodo === 'GET' && r.length === 1 && r[0] === 'especialidades') return { accion: 'especialidades', datos: {} }
  if (metodo === 'GET' && r.length === 1 && r[0] === 'profesionales') return { accion: 'profesionales', datos: q }
  if (metodo === 'GET' && r.length === 2 && r[0] === 'profesionales') return { accion: 'profesional', datos: { id: r[1] } }
  if (metodo === 'GET' && r.length === 3 && r[0] === 'profesionales' && r[2] === 'disponibilidad') return { accion: 'disponibilidad', datos: { ...q, id: r[1] } }
  if (metodo === 'POST' && r.length === 1 && r[0] === 'citas') return { accion: 'reservar', datos: {} }
  if (metodo === 'GET' && r.length === 2 && r[0] === 'citas') return { accion: 'cita', datos: { id: r[1] } }
  if (metodo === 'POST' && r.length === 3 && r[0] === 'citas' && r[2] === 'cancelar') return { accion: 'cancelar', datos: { id: r[1] } }
  return null
}

Deno.serve(async (req) => {
  const t0 = Date.now()
  const idPedido = crypto.randomUUID()
  const url = new URL(req.url)
  const r = partes(url)
  const metodo = req.method.toUpperCase()

  if (metodo === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (metodo === 'GET' && r.length === 0) {
    // API_DOCS_URL (secreto opcional): dirección pública de /api-docs/ del directorio.
    return json(200, { nombre: 'API RedMédica', version: VERSION, documentacion: Deno.env.get('API_DOCS_URL') || 'Pedila a RedMédica (directorio → /api-docs/)' }, idPedido)
  }

  const ruta = enrutar(metodo, r, url)
  if (!ruta) return error(404, 'RUTA_DESCONOCIDA', 'Esa ruta no existe. Mirá la documentación.', idPedido)

  const auth = req.headers.get('authorization') || ''
  const clave = (auth.toLowerCase().startsWith('bearer ') ? auth.slice(7) : req.headers.get('x-api-key') || '').trim()
  if (!/^rm_(live|test)_[0-9a-f]{48}$/.test(clave)) {
    return error(401, 'CLAVE_INVALIDA', 'Falta la clave de acceso (Authorization: Bearer rm_…) o tiene un formato inválido.', idPedido)
  }

  const sb = sbAdmin()
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || null
  const { data: aut, error: eAut } = await sb.rpc('api_v1', { p_accion: 'autenticar', p: { clave } })
  if (eAut) return error(500, 'ERROR_INTERNO', 'No se pudo validar la clave. Probá de nuevo.', idPedido)
  const a = aut as Respuesta & { cliente?: { id: string } }
  if (a.http !== 200 || !a.cliente) {
    const e = (a as { error?: { codigo: string; mensaje: string } }).error
    return error(a.http || 401, e?.codigo || 'CLAVE_INVALIDA', e?.mensaje || 'Clave inválida.', idPedido)
  }
  const cliente = a.cliente.id

  let codigo = 500
  try {
    const datos: Record<string, unknown> = { ...ruta.datos, cliente }
    if (metodo === 'POST') {
      const texto = await req.text()
      if (texto.length > MAX_CUERPO) {
        codigo = 413
        return error(413, 'CUERPO_GRANDE', 'El cuerpo de la solicitud es demasiado grande.', idPedido)
      }
      let cuerpo: unknown = {}
      if (texto.trim()) {
        try {
          cuerpo = JSON.parse(texto)
        } catch {
          codigo = 400
          return error(400, 'JSON_INVALIDO', 'El cuerpo no es JSON válido.', idPedido)
        }
      }
      if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
        codigo = 400
        return error(400, 'JSON_INVALIDO', 'El cuerpo tiene que ser un objeto JSON.', idPedido)
      }
      datos.cuerpo = cuerpo
      datos.idempotencia = req.headers.get('idempotency-key') || ''
    }

    const { data, error: eRpc } = await sb.rpc('api_v1', { p_accion: ruta.accion, p: datos })
    if (eRpc) {
      console.error('[api-v1]', idPedido, ruta.accion, eRpc.message)
      codigo = 500
      return error(500, 'ERROR_INTERNO', 'Algo falló de nuestro lado. Si se repite, escribinos con este id: ' + idPedido, idPedido)
    }
    const res = data as Respuesta
    codigo = res.http || 200
    const { http: _http, ...cuerpo } = res
    return json(codigo, cuerpo, idPedido)
  } finally {
    // El registro no puede frenar la respuesta ni cambiarla; waitUntil deja que termine después de responder.
    const registro = sb
      .rpc('api_v1', { p_accion: 'registrar', p: { cliente, metodo, ruta: '/' + r.join('/'), codigo, ms: Date.now() - t0, ip } })
      .then(() => {}, () => {})
    ;(globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(registro)
  }
})
