import { ref } from 'vue'

/**
 * Estado compartido del overlay de perfil (mismo criterio que useBusqueda):
 * cualquier tarjeta, en cualquier vista, dispara `abrir(id)` — igual a
 * verPerfil(id) global en medicos.html. El fetch de datos del perfil en sí
 * vive en usePerfilMedico (T2.4).
 */
const abiertoId = ref<string | null>(null)

export function usePerfilOverlay() {
  function abrir(id: string): void {
    abiertoId.value = id
  }
  function cerrar(): void {
    abiertoId.value = null
  }
  return { abiertoId, abrir, cerrar }
}
