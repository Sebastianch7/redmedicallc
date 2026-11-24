import { ref } from 'vue'
import { sb } from './supabase'
import { useEstadoStaff } from './estado'

/**
 * "Mis datos profesionales" — igual a `openMyProfile()`/`saveMyProfile()` de
 * index.html:1904-1930. Estos datos aparecen en el pie de recetas,
 * certificados y órdenes de examen; `professional_id` es el vínculo entre la
 * cuenta y la ficha de profesional (filtra "ver solo mi propia agenda" en
 * `modules/agenda/api.ts` y el scope de `modules/control`) — sin esta
 * pantalla no había forma de asignarlo a una cuenta creada de cero en el
 * monorepo nuevo.
 */
const abierto = ref(false)
const nombre = ref('')
const documento = ref('')
const especialidad = ref('')
const licencia = ref('')
const profesionalId = ref<string | null>(null)
const guardando = ref(false)

export function useMiPerfil() {
  function abrir(): void {
    const { userName, userDoc, userSpecialty, userLicense, myProfId } = useEstadoStaff()
    nombre.value = userName.value
    documento.value = userDoc.value
    especialidad.value = userSpecialty.value
    licencia.value = userLicense.value
    profesionalId.value = myProfId.value
    abierto.value = true
  }

  function cerrar(): void {
    abierto.value = false
  }

  async function guardar(): Promise<{ ok: boolean; error?: string }> {
    const { user, userName, userDoc, userSpecialty, userLicense, myProfId } = useEstadoStaff()
    if (!user.value) return { ok: false, error: 'Sesión no encontrada.' }

    guardando.value = true
    const payload = {
      full_name: nombre.value.trim() || null,
      document: documento.value.trim() || null,
      specialty: especialidad.value.trim() || null,
      license: licencia.value.trim() || null,
      professional_id: profesionalId.value || null,
    }
    const { error } = await sb.from('profiles').update(payload).eq('id', user.value.id)
    guardando.value = false
    if (error) return { ok: false, error: 'Error: ' + error.message }

    userName.value = payload.full_name || userName.value
    userDoc.value = payload.document || ''
    userSpecialty.value = payload.specialty || ''
    userLicense.value = payload.license || ''
    myProfId.value = payload.professional_id
    abierto.value = false
    return { ok: true }
  }

  return { abierto, nombre, documento, especialidad, licencia, profesionalId, guardando, abrir, cerrar, guardar }
}
