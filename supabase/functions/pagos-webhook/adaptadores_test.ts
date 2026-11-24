// deno test --allow-env supabase/functions/pagos-webhook/adaptadores_test.ts
import { assertEquals, assertRejects } from 'jsr:@std/assert@1'
import { ADAPTADORES, FirmaInvalida, verificarFirmaStripe } from './adaptadores.ts'

const SECRETO = 'whsec_prueba'

async function firmar(cuerpo: string, t: number): Promise<string> {
  const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRETO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const f = await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(`${t}.${cuerpo}`))
  return `t=${t},v1=${[...new Uint8Array(f)].map((b) => b.toString(16).padStart(2, '0')).join('')}`
}

const EVENTO = JSON.stringify({
  id: 'evt_123',
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_test_abc', object: 'checkout.session', payment_status: 'paid', amount_total: 2500, currency: 'usd' } },
})

Deno.test('firma de Stripe: válida, vencida y adulterada', async () => {
  const t = Math.floor(Date.now() / 1000)
  assertEquals(await verificarFirmaStripe(EVENTO, await firmar(EVENTO, t), SECRETO), true)
  assertEquals(await verificarFirmaStripe(EVENTO, await firmar(EVENTO, t - 600), SECRETO), false)
  assertEquals(await verificarFirmaStripe(EVENTO.replace('2500', '1'), await firmar(EVENTO, t), SECRETO), false)
  assertEquals(await verificarFirmaStripe(EVENTO, 'basura', SECRETO), false)
})

Deno.test('Stripe: normaliza el evento (centavos → unidades, moneda en mayúsculas)', async () => {
  Deno.env.set('STRIPE_WEBHOOK_SECRET', SECRETO)
  const t = Math.floor(Date.now() / 1000)
  const req = new Request('http://x', { method: 'POST', headers: { 'stripe-signature': await firmar(EVENTO, t) } })
  const ev = await ADAPTADORES.stripe.interpretar(EVENTO, req)
  assertEquals({ ...ev, payload: undefined }, { evento_id: 'evt_123', token: 'cs_test_abc', estado: 'confirmado', monto: 25, moneda: 'USD', payload: undefined })
})

Deno.test('Stripe: firma mala → FirmaInvalida (el webhook responde 400)', async () => {
  Deno.env.set('STRIPE_WEBHOOK_SECRET', SECRETO)
  const req = new Request('http://x', { method: 'POST', headers: { 'stripe-signature': 't=1,v1=00' } })
  await assertRejects(() => ADAPTADORES.stripe.interpretar(EVENTO, req), FirmaInvalida)
})
