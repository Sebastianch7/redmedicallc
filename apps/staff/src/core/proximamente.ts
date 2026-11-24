import { ref } from 'vue'

/**
 * Igual criterio que `@redmedica/portal`'s `core/proximamente.ts`: para
 * acciones que en index.html van a un módulo todavía no migrado (acá:
 * "Creá tu clínica", el alta desde cero — T4.usuarios solo cubrió la
 * vista de solo-lectura). Se reemplaza por la acción real cuando llegue su
 * propia tarea.
 */
const mensaje = ref<string | null>(null)
let temporizador: ReturnType<typeof setTimeout> | null = null

export function useProximamente() {
  function avisar(texto: string): void {
    mensaje.value = texto
    if (temporizador) clearTimeout(temporizador)
    temporizador = setTimeout(() => {
      mensaje.value = null
    }, 2600)
  }
  return { mensaje, avisar }
}
