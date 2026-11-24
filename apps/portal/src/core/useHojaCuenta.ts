import { ref } from 'vue'

/** Singleton — mismo criterio que `usePerfilOverlay()` de `apps/directorio`. */
const abierta = ref(false)

export function useHojaCuenta() {
  function abrir(): void {
    abierta.value = true
  }
  function cerrar(): void {
    abierta.value = false
  }
  return { abierta, abrir, cerrar }
}
