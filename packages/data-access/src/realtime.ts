import { onUnmounted } from 'vue'
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'

/**
 * Suscribe un canal y garantiza `removeChannel` al desmontar el componente
 * — el cleanup no es opcional, así que no se puede repetir la fuga de
 * index.html:5296-5329 (canal `clinica-<orgId>` que nunca se cierra).
 * Formaliza el patrón que portal.html:901-926 ya hace bien a mano.
 */
export function useRealtimeChannel(
  sb: SupabaseClient,
  channelName: string,
  setup: (channel: RealtimeChannel) => RealtimeChannel | void
): RealtimeChannel {
  const channel = sb.channel(channelName)
  const configured = setup(channel) ?? channel
  configured.subscribe()

  onUnmounted(() => {
    sb.removeChannel(configured)
  })

  return configured
}
