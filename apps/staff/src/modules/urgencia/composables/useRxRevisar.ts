import { ref } from 'vue'
import * as api from '../api'
import { decidirRevisionReceta, resumenAlertaReceta } from '../helpers'
import type { ItemReceta, RxValidarResponse } from '../types'

/**
 * Revisión de seguridad de una receta antes de emitirla — igual a
 * `rxRevisar()`/`rxCerrarAlerta()` de index.html:5557-5643. El original es
 * una función que devuelve una `Promise` y abre un modal aparte
 * (`modal2()`); acá el mismo patrón con un composable + `<ModalAlertaReceta/>`.
 * **Riesgo alto** (`PLAN_MIGRACION.md` §5): `revisar()` en sí no decide nada
 * — delega en `decidirRevisionReceta()` (`helpers.ts`, con sus propios tests
 * de fail-open, T4.urg.5) para no duplicar esa lógica acá.
 */
const abierta = ref(false)
const alerta = ref<RxValidarResponse | null>(null)
const grave = ref(false)

let resolver: ((ok: boolean) => void) | null = null
let patientIdActual: string | null = null

export function useRxRevisar() {
  /** Devuelve si hay que seguir con la emisión, y si la revisión en sí falló (para el toast de "revisala vos"). */
  async function revisar(patientId: string, items: ItemReceta[]): Promise<{ seguir: boolean; fallo: boolean }> {
    const resultado = await api.rxValidar(patientId, items)
    const decision = decidirRevisionReceta(resultado)
    if (decision.accion === 'proceder') return { seguir: true, fallo: decision.fallo }

    alerta.value = decision.alerta
    grave.value = decision.grave
    patientIdActual = patientId
    abierta.value = true
    const seguir = await new Promise<boolean>((res) => {
      resolver = res
    })
    return { seguir, fallo: false }
  }

  /** Igual a `rxCerrarAlerta(false)`. */
  function volverACorregir(): void {
    abierta.value = false
    resolver?.(false)
    resolver = null
  }

  /** Igual a `rxCerrarAlerta(true)` — emitir pese a la alerta deja constancia en la auditoría. */
  function confirmarConRiesgo(): void {
    abierta.value = false
    if (alerta.value && patientIdActual) api.registrarRecetaConAlerta(patientIdActual, resumenAlertaReceta(alerta.value))
    resolver?.(true)
    resolver = null
  }

  return { abierta, alerta, grave, revisar, volverACorregir, confirmarConRiesgo }
}
