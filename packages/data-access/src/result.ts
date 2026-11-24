/**
 * Normaliza el resultado `{data,error}` que devuelven tanto `.from()` como
 * `.rpc()` de supabase-js — misma forma en los dos casos, así que una sola
 * función alcanza para ambos. Reemplaza el destructuring manual disperso
 * (y a veces salteado por completo, ver index.html:7508/7510) por un
 * resultado que obliga a mirar `ok` antes de usar `data`.
 */
export type Result<T> = { ok: true; data: T } | { ok: false; error: Error }

export interface PostgrestLikeError {
  message: string
}

export interface PostgrestLikeResponse<T> {
  data: T | null
  error: PostgrestLikeError | null
}

/**
 * El parámetro NO se liga a `T`: las funciones de Postgres que devuelven
 * `jsonb` tipan en supabase-js como `Json` genérico (no como la forma real
 * del payload), así que atar el tipo de entrada a `T` rompería con un error
 * de estructura en cualquier RPC — acá se confía en el `<T>` explícito del
 * call-site, igual que ya hacía cada pantalla al castear el `data` a mano.
 */
export async function resolve<T>(query: PromiseLike<PostgrestLikeResponse<unknown>>): Promise<Result<T>> {
  const { data, error } = await query
  if (error) return { ok: false, error: new Error(error.message) }
  return { ok: true, data: data as T }
}

export interface ToastNotifier {
  toast(message: string, type?: 'info' | 'ok' | 'warn' | 'err'): void
}

/**
 * Igual al ~80% de los call-sites de index.html: `if(error) toast(...)`.
 * Devuelve `undefined` en error (ya avisado por el toast) para poder hacer
 * `const data = await resolveOrToast(...); if (!data) return;`
 */
export async function resolveOrToast<T>(
  query: PromiseLike<PostgrestLikeResponse<unknown>>,
  notify: ToastNotifier,
  errorMessage?: string
): Promise<T | undefined> {
  const result = await resolve<T>(query)
  if (!result.ok) {
    notify.toast(errorMessage ?? result.error.message, 'err')
    return undefined
  }
  return result.data
}

/**
 * Igual al wrapper `rpc()` de portal.html:675: normaliza y lanza, para los
 * call-sites que ya arman su propio try/catch con `aviso()`/`alert()`.
 */
export async function resolveOrThrow<T>(query: PromiseLike<PostgrestLikeResponse<unknown>>): Promise<T> {
  const result = await resolve<T>(query)
  if (!result.ok) throw result.error
  return result.data
}
