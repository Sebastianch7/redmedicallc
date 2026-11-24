import { ref } from 'vue'
import { can, type AccesoPorArea } from './roleAccess'
import { useEstadoStaff } from './estado'

/**
 * Igual a `state.module`/`showModule()`/`applyRole()` (la parte de elegir
 * módulo inicial) de index.html:5843-5867 y :2419-2424. Los 6 módulos que
 * `showModule()` sabe mostrar tienen vista real (`control` cerró con
 * T4.control.1); `ModuloPendiente` queda solo como red de seguridad
 * defensiva, sin ningún valor de `Modulo` que la alcance hoy. `enfermeria`
 * no se portó: no hay ningún botón en el `index.html` actual que dispare
 * `showModule('enfermeria')` — el nav de `mod-enfermeria`/`view-enfermeria`
 * que `showModule()` sigue manejando es código vestigial, igual que
 * `open-prof`/`open-pat`/`open-clinic` (T4.prof/T4.clinica) — no se replica.
 */
/** `usuarios` (Usuarios y permisos) no existe como módulo en index.html: allá era un modal + una pestaña de Administración. */
/** `plataforma` es de la administración de RedMédica, no de la clínica (`esAdminPlataforma`). */
export type Modulo = 'agenda' | 'agendamiento' | 'urgencia' | 'hospitalizacion' | 'control' | 'administracion' | 'usuarios' | 'plataforma'

const CLAVE_ULTIMO_MODULO = 'his_last_module'

/** Igual a index.html:5895 (`order`, dentro de `applyRole()`). */
const ORDEN_MODULOS: Modulo[] = ['agenda', 'urgencia', 'hospitalizacion', 'agendamiento', 'administracion']

const modulo = ref<Modulo>('agenda')

function permitido(m: Modulo): boolean {
  if (m === 'plataforma') return useEstadoStaff().esAdminPlataforma.value
  const area: keyof AccesoPorArea = m === 'usuarios' ? 'users' : m
  return can(area)
}

const MODULOS: Modulo[] = ['agenda', 'agendamiento', 'urgencia', 'hospitalizacion', 'control', 'administracion', 'usuarios', 'plataforma']

function mostrarModulo(m: Modulo): void {
  modulo.value = m
  try {
    localStorage.setItem(CLAVE_ULTIMO_MODULO, m)
  } catch {
    /* localStorage puede no estar disponible (modo privado); no es crítico */
  }
}

/** Igual a las últimas líneas de `applyRole()` (index.html:2419-2424): restaura el último módulo, o el primero disponible para el rol. */
function elegirModuloInicial(): void {
  let guardado: string | null = null
  try {
    guardado = localStorage.getItem(CLAVE_ULTIMO_MODULO)
  } catch {
    /* ignorar */
  }
  if (guardado && MODULOS.includes(guardado as Modulo) && permitido(guardado as Modulo)) {
    mostrarModulo(guardado as Modulo)
    return
  }
  mostrarModulo(ORDEN_MODULOS.find((m) => permitido(m)) || (permitido('plataforma') ? 'plataforma' : 'urgencia'))
}

export function useModuloShell() {
  return { modulo, mostrarModulo, elegirModuloInicial }
}
