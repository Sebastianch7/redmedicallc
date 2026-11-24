/**
 * Solo lo necesitan las funciones que Meta llama directo desde su propia
 * infraestructura server-to-server (`whatsapp-webhook`) — no hay preflight
 * de navegador real acá, pero Supabase igual expone estas funciones por
 * HTTPS público, así que respondemos CORS de forma explícita en vez de
 * dejarlo implícito.
 */
export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
