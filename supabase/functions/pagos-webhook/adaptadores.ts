// Adaptadores de pasarela para el webhook genérico (pagos-webhook).
//
// Cada pasarela es un adaptador que sabe UNA cosa: convertir el aviso que manda esa pasarela en un evento normalizado,
// verificándolo antes (firma, o preguntándole a la pasarela el estado real). Toda la lógica de negocio (qué se activa,
// idempotencia, monto esperado) está en la base: privado.pago_pasarela_resultado. Sumar una pasarela = escribir un
// adaptador acá y una fila en la tabla `pasarelas`; no se toca nada más.

import { estadoPago, type FlowConfig } from '../pago-flow/flow.ts'

export type EstadoNormalizado = 'confirmado' | 'rechazado' | 'anulado' | 'pendiente'

export interface EventoPasarela {
  /** Único por pasarela: si llega dos veces, la base lo ignora la segunda. */
  evento_id: string
  /** El identificador del cobro en la pasarela (se guardó en pagos.proveedor_token al iniciar). */
  token: string
  estado: EstadoNormalizado
  /** Lo que la pasarela dice que cobró (unidades, no centavos). La base lo compara con lo que calculó. */
  monto?: number
  moneda?: string
  payload: unknown
}

export interface Adaptador {
  proveedor: string
  /** ¿Están los secretos? Sin ellos el webhook responde 503 y no toca nada. */
  configurado(): boolean
  /** null = aviso que no corresponde a un cobro (se responde 200 y se ignora). Lanza si la firma no es válida. */
  interpretar(cuerpo: string, req: Request): Promise<EventoPasarela | null>
}

export class FirmaInvalida extends Error {}

// ---------------------------------------------------------------- Flow (Chile) — CONGELADA desde 2026-10-21

function flowConfig(): FlowConfig | null {
  const apiKey = Deno.env.get('FLOW_API_KEY')
  const secretKey = Deno.env.get('FLOW_SECRET_KEY')
  if (!apiKey || !secretKey) return null
  return { apiKey, secretKey, apiUrl: (Deno.env.get('FLOW_API_URL') || 'https://sandbox.flow.cl/api').replace(/\/$/, '') }
}

const flow: Adaptador = {
  proveedor: 'flow',
  configurado: () => flowConfig() !== null,
  async interpretar(cuerpo, req) {
    // Flow manda solo el token (form). No se confía en nada más: se le pregunta el estado real.
    const tipo = req.headers.get('content-type') || ''
    const token = tipo.includes('json')
      ? (JSON.parse(cuerpo || '{}').token as string | undefined)
      : new URLSearchParams(cuerpo).get('token') || undefined
    if (!token) return null
    const st = await estadoPago(flowConfig()!, token)
    const estado: EstadoNormalizado = st.status === 2 ? 'confirmado' : st.status === 3 ? 'rechazado' : st.status === 4 ? 'anulado' : 'pendiente'
    return { evento_id: `${token}:${st.status}`, token, estado, monto: Number(st.amount), moneda: String(st.currency || '').toUpperCase(), payload: st }
  },
}

// ---------------------------------------------------------------- Stripe — EN EVALUACIÓN (sin activar)
// Checkout alojado: al iniciar, el adaptador de cobro (a escribir cuando se active) crea la sesión y guarda su id como
// proveedor_token. Acá llega checkout.session.completed / async_payment_* / expired.

async function hmacHex(secreto: string, texto: string): Promise<string> {
  const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const firma = await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(texto))
  return [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function igualesSinFiltrarTiempo(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

/** Verifica la cabecera Stripe-Signature ("t=…,v1=…"): HMAC-SHA256 de "t.cuerpo", con 5 minutos de tolerancia. */
export async function verificarFirmaStripe(cuerpo: string, cabecera: string, secreto: string, ahora = Date.now()): Promise<boolean> {
  const partes = Object.fromEntries(cabecera.split(',').map((p) => p.split('=', 2) as [string, string]))
  const t = Number(partes.t)
  const firmas = cabecera.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3))
  if (!t || !firmas.length || Math.abs(ahora / 1000 - t) > 300) return false
  const esperada = await hmacHex(secreto, `${t}.${cuerpo}`)
  return firmas.some((f) => igualesSinFiltrarTiempo(f, esperada))
}

const stripe: Adaptador = {
  proveedor: 'stripe',
  configurado: () => !!Deno.env.get('STRIPE_WEBHOOK_SECRET'),
  async interpretar(cuerpo, req) {
    const ok = await verificarFirmaStripe(cuerpo, req.headers.get('stripe-signature') || '', Deno.env.get('STRIPE_WEBHOOK_SECRET')!)
    if (!ok) throw new FirmaInvalida('Firma de Stripe inválida')
    const ev = JSON.parse(cuerpo)
    const s = ev?.data?.object
    if (!s?.id || s.object !== 'checkout.session') return null
    const estado: EstadoNormalizado | null =
      ev.type === 'checkout.session.completed' ? (s.payment_status === 'paid' ? 'confirmado' : 'pendiente')
      : ev.type === 'checkout.session.async_payment_succeeded' ? 'confirmado'
      : ev.type === 'checkout.session.async_payment_failed' ? 'rechazado'
      : ev.type === 'checkout.session.expired' ? 'anulado'
      : null
    if (!estado) return null
    return {
      evento_id: String(ev.id),
      token: String(s.id),
      estado,
      // Stripe manda centavos; USD tiene 2 decimales.
      monto: typeof s.amount_total === 'number' ? s.amount_total / 100 : undefined,
      moneda: typeof s.currency === 'string' ? s.currency.toUpperCase() : undefined,
      payload: ev,
    }
  },
}

export const ADAPTADORES: Record<string, Adaptador> = { flow, stripe }
