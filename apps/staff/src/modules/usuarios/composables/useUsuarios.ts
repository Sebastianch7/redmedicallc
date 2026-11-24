import { ref } from 'vue'
import type { Rol } from '../../../core/estado'
import { useEstadoStaff } from '../../../core/estado'
import * as api from '../api'
import { cargarPermisos } from '../../../core/useArranque'
import { daControlTotal, type PermisoCatalogo, type RolClinica } from '../permisos'
import type { CambioRegistrado, SolicitudAcceso, UsuarioOrg } from '../api'

export type { SolicitudAcceso, UsuarioOrg } from '../api'
export type TabUsuarios = 'personal' | 'roles' | 'permisos' | 'historial'

const tab = ref<TabUsuarios>('personal')
const cargando = ref(false)
const error = ref<string | null>(null)
const usuarios = ref<UsuarioOrg[]>([])
const historial = ref<CambioRegistrado[]>([])
const cargandoHistorial = ref(false)
/** Id del usuario cuyo rol se está guardando (para deshabilitar solo su fila). */
const guardandoId = ref<string | null>(null)
/** Cambio a un rol con control total esperando confirmación: no se hace con un solo clic. */
const pendienteAdmin = ref<{ usuario: UsuarioOrg; rol: Rol } | null>(null)
const solicitudes = ref<SolicitudAcceso[]>([])
/** Persona a la que se le está por quitar el acceso (confirmación con motivo). */
const pendienteQuitar = ref<UsuarioOrg | null>(null)
const motivoQuitar = ref('')
const procesandoId = ref<string | null>(null)
/** Roles de la clínica y catálogo de permisos (solo para quien gestiona personal y roles). */
const roles = ref<RolClinica[]>([])
const catalogo = ref<PermisoCatalogo[]>([])

/**
 * Módulo "Usuarios y permisos" — reemplaza al modal de solo lectura
 * (`openUsers()`, index.html:8066) y a la pestaña "Crear usuario" de
 * Administración (`loadAdminUsuarios()`/`changeUserRole()`/`guardarVerCaja()`,
 * index.html:9986-10049), que todavía no estaba migrada.
 */
export function useUsuarios() {
  const { org } = useEstadoStaff()

  async function cargar(): Promise<void> {
    cargando.value = true
    error.value = null
    try {
      const [lista, sol, rs, cat] = await Promise.all([api.cargarUsuarios(), api.cargarSolicitudes(), api.cargarRoles(), api.cargarCatalogo()])
      usuarios.value = lista
      solicitudes.value = sol
      roles.value = rs
      catalogo.value = cat
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo cargar el personal'
    } finally {
      cargando.value = false
    }
  }

  async function cargarHistorial(): Promise<void> {
    cargandoHistorial.value = true
    try {
      historial.value = await api.cargarHistorialPermisos()
    } catch {
      historial.value = []
    } finally {
      cargandoHistorial.value = false
    }
  }

  async function aplicarRol(u: UsuarioOrg, rol: Rol): Promise<{ ok: boolean; error?: string }> {
    guardandoId.value = u.id
    const r = await api.cambiarRol(u.id, rol)
    guardandoId.value = null
    if (r.ok) u.role = rol
    return r
  }

  /** Pedir un cambio de rol. Pasar a dirección queda esperando confirmación (`pendienteAdmin`). */
  async function pedirCambioRol(u: UsuarioOrg, rol: Rol): Promise<{ ok: boolean; error?: string; confirmar?: boolean }> {
    if (rol === u.role) return { ok: true }
    // Dar un rol con "Gestionar personal y roles" es dar control total: pide confirmación aparte.
    if (daControlTotal(roles.value.find((x) => x.clave === rol))) {
      pendienteAdmin.value = { usuario: u, rol }
      return { ok: true, confirmar: true }
    }
    return aplicarRol(u, rol)
  }

  async function confirmarAdmin(): Promise<{ ok: boolean; error?: string }> {
    const p = pendienteAdmin.value
    pendienteAdmin.value = null
    if (!p) return { ok: false }
    return aplicarRol(p.usuario, p.rol)
  }

  function cancelarAdmin(): void {
    pendienteAdmin.value = null
  }

  async function guardarVerCaja(valor: boolean): Promise<{ ok: boolean; error?: string }> {
    const r = await api.guardarSecretariaVeCaja(valor)
    if (r.ok && org.value) org.value.secretaria_ve_caja = valor
    return r
  }

  async function aprobar(s: SolicitudAcceso, rol: Rol): Promise<{ ok: boolean; error?: string }> {
    procesandoId.value = s.id
    const r = await api.aprobarUsuario(s.id, rol)
    procesandoId.value = null
    if (r.ok) await cargar()
    return r
  }

  async function rechazar(s: SolicitudAcceso): Promise<{ ok: boolean; error?: string }> {
    procesandoId.value = s.id
    const r = await api.rechazarSolicitud(s.id)
    procesandoId.value = null
    if (r.ok) solicitudes.value = solicitudes.value.filter((x) => x.id !== s.id)
    return r
  }

  function pedirQuitarAcceso(u: UsuarioOrg): void {
    motivoQuitar.value = ''
    pendienteQuitar.value = u
  }

  function cancelarQuitar(): void {
    pendienteQuitar.value = null
  }

  async function confirmarQuitar(): Promise<{ ok: boolean; error?: string; nombre?: string }> {
    const u = pendienteQuitar.value
    if (!u) return { ok: false }
    procesandoId.value = u.id
    const r = await api.quitarAcceso(u.id, motivoQuitar.value)
    procesandoId.value = null
    if (r.ok) {
      pendienteQuitar.value = null
      await cargar()
    }
    return { ...r, nombre: u.full_name || u.email }
  }

  async function recargarRoles(): Promise<void> {
    roles.value = await api.cargarRoles()
    // El rol propio pudo cambiar: el menú y los botones se recalculan con los permisos nuevos.
    await cargarPermisos()
  }

  async function crearRol(nombre: string, copiarDe: string | null): Promise<{ ok: boolean; error?: string; clave?: string }> {
    const r = await api.crearRol(nombre, copiarDe)
    if (r.ok) await recargarRoles()
    return r
  }

  async function guardarRol(clave: string, nombre: string, permisos: string[]): Promise<{ ok: boolean; error?: string }> {
    const r = await api.guardarRol(clave, nombre, permisos)
    if (r.ok) await recargarRoles()
    return r
  }

  async function eliminarRol(clave: string): Promise<{ ok: boolean; error?: string }> {
    const r = await api.eliminarRol(clave)
    if (r.ok) await recargarRoles()
    return r
  }

  return {
    roles,
    catalogo,
    crearRol,
    guardarRol,
    eliminarRol,
    tab,
    solicitudes,
    pendienteQuitar,
    motivoQuitar,
    procesandoId,
    aprobar,
    rechazar,
    pedirQuitarAcceso,
    cancelarQuitar,
    confirmarQuitar,
    cargando,
    error,
    usuarios,
    historial,
    cargandoHistorial,
    guardandoId,
    pendienteAdmin,
    cargar,
    cargarHistorial,
    pedirCambioRol,
    confirmarAdmin,
    cancelarAdmin,
    guardarVerCaja,
  }
}
