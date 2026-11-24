import { createSupabaseClient } from '@redmedica/supabase-client'

/** Igual a medicos.html:391-393 — pública, sin sesión propia. */
export const sb = createSupabaseClient('redmedica-directorio', { persistSession: false })
