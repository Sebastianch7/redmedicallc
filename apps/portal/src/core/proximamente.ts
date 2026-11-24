import { ref } from 'vue'

/**
 * Placeholder deliberado para acciones que en portal.html van a otro módulo
 * todavía sin migrar (perfil de médico embebido, pago manual, videollamada)
 * — ver PLAN_MIGRACION.md §3, orden de módulos de Fase 3. En vez de un botón
 * roto o sin `onclick`, avisa que esa parte todavía no está migrada. Se
 * reemplaza por la acción real módulo a módulo, a medida que avanza la
 * SPRINT (T3.red, T3.tele).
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
