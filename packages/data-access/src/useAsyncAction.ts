import { ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'

/**
 * Da "gratis" lo que hoy falta en la mayoría de los call-sites (ver
 * relevamiento): estado de "en vuelo" para deshabilitar el botón, y un
 * error que siempre se ve (nunca queda en silencio). Combina bien con
 * `resolveOrThrow`.
 */
export function useAsyncAction<Args extends unknown[], T>(fn: (...args: Args) => Promise<T>) {
  const pending = ref(false)
  const { toast } = useNotify()

  async function run(...args: Args): Promise<T | undefined> {
    pending.value = true
    try {
      return await fn(...args)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Ocurrió un error', 'err')
      return undefined
    } finally {
      pending.value = false
    }
  }

  return { run, pending }
}
