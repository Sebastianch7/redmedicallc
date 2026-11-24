import type { PaisInfo } from './pais'
import { ref } from 'vue'

/**
 * Equivalente al objeto global `state` de index.html — un solo estado
 * compartido por toda la app (mismo motivo que `E`/`useEstadoPortal()` en
 * `apps/portal`: hay una sola sesión activa a la vez).
 */
/**
 * Clave del rol de la persona dentro de su clínica (`profiles.role`). Desde la
 * fase de roles configurables (supabase/_respaldo_roles/2026-10-05) cada
 * clínica puede crear los suyos: ya no es una lista fija. Los 9 predefinidos
 * conservan su clave (`admin`, `medico`, …).
 */
export type Rol = string

export interface OrganizationInfo {
  name?: string
  address?: string | null
  phone?: string | null
  rif?: string | null
  join_code?: string
  secretaria_ve_caja?: boolean
  /** Tasa Bs por USD, sugerida en "Registrar movimiento de caja" (T4.adm.3) — igual a `state.org.usd_rate`. */
  usd_rate?: number | null
  /** País de la clínica — ver `core/pais.ts`. */
  country_code?: string
  countries?: PaisInfo | null
}

const user = ref<{ id: string; email?: string } | null>(null)
const orgId = ref<string | null>(null)
const role = ref<Rol | null>(null)
const userName = ref('')
const userDoc = ref('')
const userSpecialty = ref('')
const userLicense = ref('')
const myProfId = ref<string | null>(null)
const org = ref<OrganizationInfo | null>(null)
const orgName = ref('')
/** Permisos del rol de la persona en su clínica (`mis_permisos()`): de acá sale todo lo que se ve y se puede hacer. */
const permisos = ref<Set<string>>(new Set())
/** Nombre visible de cada rol de la clínica, por clave (`roles`). */
const nombresRol = ref<Record<string, string>>({})
/** Administración de RedMédica (`es_admin_plataforma()`): modera clínicas, publicaciones y opiniones de toda la red. No depende de la clínica. */
const esAdminPlataforma = ref(false)

/** Único estado compartido — mismo criterio que `useEstadoPortal()` en `apps/portal`. */
export function useEstadoStaff() {
  return { user, orgId, role, userName, userDoc, userSpecialty, userLicense, myProfId, org, orgName, permisos, nombresRol, esAdminPlataforma }
}
