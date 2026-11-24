import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import type { ConsentimientoInstitucion } from '@redmedica/domain-consentimiento'
import { sb } from '../../../core/supabase'

interface RevocarResponse {
  ok?: boolean
  error?: string
  aviso?: string
}

/**
 * Igual a `cargarPermisos()`/`retirarPermiso()` de portal.html:1605-1710.
 * El estado de cada institución se resuelve con `resolverAccesoConsentimiento()`
 * (`@redmedica/domain-consentimiento`) en la vista, no acá — esto solo trae
 * los datos.
 */
export function useMisPermisos() {
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const permisos = ref<ConsentimientoInstitucion[]>([])

  async function cargar(): Promise<void> {
    cargando.value = true
    error.value = null
    const r = await resolve<ConsentimientoInstitucion[]>(sb.rpc('portal_mis_permisos'))
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    permisos.value = r.data || []
  }

  /** Igual a `retirarPermiso()` de portal.html:1701-1710 (confirm explícito, la clínica igual conserva la ficha por ley). */
  async function retirar(link: string, clinica: string): Promise<void> {
    const ok = confirm(
      `¿Retirar el permiso a ${clinica}?\n\n` +
        'Deja de mostrarte su información en la app y sale de tu historia unificada. Las demás instituciones no se tocan.\n\n' +
        'La clínica conserva tu ficha médica porque la ley la obliga a guardarla.'
    )
    if (!ok) return
    const r = await resolve<RevocarResponse>(sb.rpc('portal_revocar_consentimiento', { p_link: link, p_motivo: undefined }))
    if (!r.ok) {
      window.alert(r.error.message)
      return
    }
    if (r.data.ok === false) {
      window.alert(r.data.error || 'No se pudo.')
      return
    }
    if (r.data.aviso) window.alert(r.data.aviso)
    await cargar()
  }

  return { cargando, error, permisos, cargar, retirar }
}
