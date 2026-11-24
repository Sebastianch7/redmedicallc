import { ref } from 'vue'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import type { PaisInfo } from '../../../core/pais'

/**
 * Igual a `openClinicSettings()`/`saveClinic()` de index.html:5068-5113. La
 * clave de jefatura es "una cortina, no un candado" (nota original
 * preservada tal cual en la plantilla) — lo que protege de verdad la caja,
 * la auditoría y las recetas son los permisos por rol, no este PIN.
 */
const abierta = ref(false)
const guardando = ref(false)

export function useClinica() {
  function abrir(): void {
    abierta.value = true
  }

  function cerrar(): void {
    abierta.value = false
  }

  async function guardar(datos: {
    name: string
    address: string
    phone: string
    rif: string
    /** País elegido; null = no tocarlo. */
    pais: PaisInfo | null
    nuevaClave: string
  }): Promise<{ ok: boolean; error?: string }> {
    const { orgId, org, orgName } = useEstadoStaff()
    const name = datos.name.trim()
    if (!name) return { ok: false, error: 'El nombre no puede quedar vacío' }

    guardando.value = true

    // La clave se cambia por una función que valida el rol y deja registro
    // — no se escribe directo a la tabla. Vacío = no tocarla.
    const nuevaClave = datos.nuevaClave.trim()
    if (nuevaClave) {
      const { data } = await sb.rpc('set_clave_jefatura', { p_clave: nuevaClave === 'quitar' ? '' : nuevaClave })
      const rc = data as unknown as { ok?: boolean; error?: string } | null
      if (rc && rc.ok === false) {
        guardando.value = false
        return { ok: false, error: rc.error }
      }
    }

    const payload = {
      name,
      address: datos.address.trim() || null,
      phone: datos.phone.trim() || null,
      rif: datos.rif.trim() || null,
      ...(datos.pais ? { country_code: datos.pais.code } : {}),
    }
    const { error } = await sb.from('organizations').update(payload).eq('id', orgId.value || '')
    guardando.value = false
    if (error) return { ok: false, error: 'Error al guardar: ' + error.message }

    org.value = { ...(org.value || {}), ...payload, ...(datos.pais ? { countries: datos.pais } : {}) }
    orgName.value = name
    abierta.value = false
    return { ok: true }
  }

  return { abierta, guardando, abrir, cerrar, guardar }
}
