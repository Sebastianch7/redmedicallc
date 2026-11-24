// Cliente mínimo de la API de Flow (https://www.flow.cl/docs/api.html). Sin dependencias: Web Crypto y fetch.
//
// Firma: HMAC-SHA256 (hex) con la secretKey sobre la concatenación nombre+valor de todos los parámetros
// ordenados alfabéticamente por nombre, sin el propio "s". Va como parámetro "s".
// Estados de un pago (payment/getStatus): 1 pendiente, 2 pagado, 3 rechazado, 4 anulado.

export interface FlowConfig {
  apiKey: string
  secretKey: string
  /** https://sandbox.flow.cl/api (pruebas) o https://www.flow.cl/api (producción). */
  apiUrl: string
}

export function cadenaAFirmar(params: Record<string, string | number>): string {
  return Object.keys(params)
    .filter((k) => k !== 's')
    .sort()
    .map((k) => k + String(params[k]))
    .join('')
}

export async function firmar(params: Record<string, string | number>, secretKey: string): Promise<string> {
  const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secretKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const firma = await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(cadenaAFirmar(params)))
  return [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function conFirma(cfg: FlowConfig, params: Record<string, string | number>): Promise<URLSearchParams> {
  const todos = { ...params, apiKey: cfg.apiKey }
  const s = await firmar(todos, cfg.secretKey)
  const body = new URLSearchParams()
  for (const [k, v] of Object.entries(todos)) body.set(k, String(v))
  body.set('s', s)
  return body
}

export interface FlowCrearPago {
  commerceOrder: string
  subject: string
  currency: 'CLP'
  amount: number
  email: string
  urlConfirmation: string
  urlReturn: string
}

/** payment/create → { url, token, flowOrder }. Al pagador se lo manda a url + '?token=' + token. */
export async function crearPago(cfg: FlowConfig, p: FlowCrearPago): Promise<{ url: string; token: string; flowOrder: number }> {
  const body = await conFirma(cfg, { ...p, paymentMethod: 9 })
  const r = await fetch(`${cfg.apiUrl}/payment/create`, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.token) throw new Error(`Flow payment/create ${r.status}: ${j.message || JSON.stringify(j).slice(0, 200)}`)
  return j
}

/** payment/getStatus: el estado real del pago. Nunca se confía en lo que llega en el aviso: se pregunta a Flow. */
export async function estadoPago(cfg: FlowConfig, token: string): Promise<{ status: number; commerceOrder: string; amount: number; currency: string; [k: string]: unknown }> {
  const q = await conFirma(cfg, { token })
  const r = await fetch(`${cfg.apiUrl}/payment/getStatus?${q.toString()}`)
  const j = await r.json().catch(() => ({}))
  if (!r.ok || typeof j.status !== 'number') throw new Error(`Flow payment/getStatus ${r.status}: ${j.message || JSON.stringify(j).slice(0, 200)}`)
  return j
}
