import { ref } from 'vue'

/**
 * Si el calendario para agendar está visible dentro del perfil de médico
 * abierto — separado de `agendarTelemedicina.ts` (que guarda los datos del
 * calendario) para que `perfilMedico.ts` pueda resetearlo al abrir/cerrar
 * un perfil sin crear una dependencia circular entre los dos módulos.
 */
const mostrandoAgenda = ref(false)

export function useMostrarAgenda() {
  return { mostrandoAgenda }
}
