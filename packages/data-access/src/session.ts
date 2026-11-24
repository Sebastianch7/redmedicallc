import { ref } from 'vue'
import type { Session, SupabaseClient } from '@supabase/supabase-js'

export interface CreateSessionStoreOptions<TProfile> {
  /** Cada app resuelve su propio perfil: staff hace join a `profiles`+`organizations`, portal llama `portal_me`. */
  loadProfile: (session: Session) => Promise<TProfile>
}

/**
 * Mecanismo compartido (suscripción a `onAuthStateChange`, cache reactiva,
 * `signOut`) sin forzar una forma única de "usuario" entre apps — cada una
 * tipa `TProfile` y provee `loadProfile` a su manera.
 */
export function createSessionStore<TProfile>(sb: SupabaseClient, opts: CreateSessionStoreOptions<TProfile>) {
  const session = ref<Session | null>(null)
  const profile = ref<TProfile | null>(null)

  sb.auth.onAuthStateChange((_event, s) => {
    session.value = s
    if (s) {
      opts.loadProfile(s).then((p) => {
        profile.value = p
      })
    } else {
      profile.value = null
    }
  })

  async function signOut(): Promise<void> {
    await sb.auth.signOut()
  }

  return { session, profile, signOut }
}
