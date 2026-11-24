import { createSupabaseClient } from '@redmedica/supabase-client'

/** Igual a verificar.html:80-82 — pública, sin sesión propia. */
export const sb = createSupabaseClient('redmedica-verificar', { persistSession: false })
