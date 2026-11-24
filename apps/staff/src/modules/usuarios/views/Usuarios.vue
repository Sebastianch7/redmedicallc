<script setup lang="ts">
/**
 * "Usuarios y permisos" — ver el docblock de `useUsuarios.ts`. Tres pestañas:
 * Personal (código de la clínica, rol de cada persona, quién ve el dinero),
 * Roles (crear y editar roles y sus permisos), Permisos por rol (matriz,
 * leída de la base) e Historial (cambios auditados).
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { useEstadoStaff, type Rol } from '../../../core/estado'
import { nombreRol, tienePermiso } from '../../../core/roleAccess'
import { titleCase } from '../../../core/titleCase'
import { agruparCatalogo, daControlTotal } from '../permisos'
import PanelRoles from '../components/PanelRoles.vue'
import { useUsuarios, type SolicitudAcceso, type TabUsuarios, type UsuarioOrg } from '../composables/useUsuarios'
import NotaAyuda from '../../../components/NotaAyuda.vue'
import { cargarFichas, crearUsuario, vincularFicha, type UsuarioCreado } from '../api'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'

const { user, org } = useEstadoStaff()
const { toast } = useNotify()
const {
  roles,
  catalogo,
  tab,
  cargando,
  error,
  usuarios,
  historial,
  cargandoHistorial,
  guardandoId,
  pendienteAdmin,
  solicitudes,
  pendienteQuitar,
  motivoQuitar,
  procesandoId,
  cargar,
  cargarHistorial,
  pedirCambioRol,
  confirmarAdmin,
  cancelarAdmin,
  guardarVerCaja,
  aprobar,
  rechazar,
  pedirQuitarAcceso,
  cancelarQuitar,
  confirmarQuitar,
} = useUsuarios()

const TABS: Array<{ id: TabUsuarios; label: string; icon: string }> = [
  { id: 'personal', label: 'Personal', icon: 'gente' },
  { id: 'roles', label: 'Roles', icon: 'llave' },
  { id: 'permisos', label: 'Permisos por rol', icon: 'candado' },
  { id: 'historial', label: 'Historial de cambios', icon: 'historia' },
]

const codigo = computed(() => org.value?.join_code || '—')
const esDireccion = computed(() => tienePermiso('usuarios_gestionar'))
const secretariaVeCaja = computed(() => org.value?.secretaria_ve_caja !== false)
const grupos = computed(() => agruparCatalogo(catalogo.value))
const rolFiltro = ref<Rol | 'todos'>('todos')
const rolesVisibles = computed(() => (rolFiltro.value === 'todos' ? roles.value : roles.value.filter((r) => r.clave === rolFiltro.value)))
const clavesRoles = computed(() => roles.value.map((r) => r.clave))
const rolPorClave = computed(() => Object.fromEntries(roles.value.map((r) => [r.clave, r])))

const pendientes = computed(() => solicitudes.value.filter((s) => s.estado === 'pendiente'))
const sinAcceso = computed(() => solicitudes.value.filter((s) => s.estado === 'sin_acceso'))

/** Rol elegido en cada pedido / persona sin acceso. Arranca en el que pidió o el que tenía (nunca dirección). */
const rolElegido = reactive<Record<string, Rol>>({})
watch(
  solicitudes,
  (lista) => {
    for (const s of lista) {
      if (!rolElegido[s.id]) rolElegido[s.id] = s.rol && clavesRoles.value.includes(s.rol) && !daControlTotal(rolPorClave.value[s.rol]) ? s.rol : clavesRoles.value.includes('medico') ? 'medico' : ''
    }
  },
  { immediate: true }
)

function nombreDe(x: { full_name?: string | null; email?: string | null }): string {
  return titleCase(x.full_name || x.email || '')
}

/** Dar acceso como dirección pide un segundo paso, igual que cambiar un rol a dirección. */
const confirmarDireccion = ref<SolicitudAcceso | null>(null)

async function onAprobar(s: SolicitudAcceso): Promise<void> {
  const rol = rolElegido[s.id]
  if (!rol) return void toast('Elegí un rol', 'err')
  if (daControlTotal(rolPorClave.value[rol]) && !confirmarDireccion.value) {
    confirmarDireccion.value = s
    return
  }
  confirmarDireccion.value = null
  const r = await aprobar(s, rol)
  if (!r.ok) toast(r.error || 'No se pudo dar acceso', 'err')
  else toast(`${nombreDe(s)} ya tiene acceso como ${nombreRol(rol)}`, 'ok')
}

async function onRechazar(s: SolicitudAcceso): Promise<void> {
  const r = await rechazar(s)
  if (!r.ok) toast(r.error || 'No se pudo rechazar', 'err')
  else toast(`Pedido de ${nombreDe(s)} rechazado`, 'ok')
}

async function onConfirmarQuitar(): Promise<void> {
  const r = await confirmarQuitar()
  if (!r.ok) toast(r.error || 'No se pudo quitar el acceso', 'err')
  else toast(`${titleCase(r.nombre || '')} ya no tiene acceso a la clínica`, 'ok')
}

/** Crear la cuenta directamente, sin que la persona se registre con el código. */
const creandoUsuario = ref(false)
const guardandoUsuario = ref(false)
const nuevo = reactive({ nombre: '', correo: '', rol: '' as Rol | '' })
const nuevoControlTotal = computed(() => !!nuevo.rol && daControlTotal(rolPorClave.value[nuevo.rol]))
/** Resultado de la creación: si el correo no salió, trae la contraseña temporal para mostrarla una sola vez. */
const creado = ref<UsuarioCreado | null>(null)

function abrirCrearUsuario(): void {
  Object.assign(nuevo, { nombre: '', correo: '', rol: clavesRoles.value.includes('medico') ? 'medico' : '' })
  creado.value = null
  creandoUsuario.value = true
}

function cerrarCrearUsuario(): void {
  creandoUsuario.value = false
  creado.value = null
}

async function onCrearUsuario(): Promise<void> {
  if (nuevo.nombre.trim().length < 3) return void toast('Escribí el nombre completo', 'err')
  if (!nuevo.correo.includes('@')) return void toast('Escribí un correo válido', 'err')
  if (!nuevo.rol) return void toast('Elegí un rol', 'err')
  guardandoUsuario.value = true
  const r = await crearUsuario({ nombre: nuevo.nombre.trim(), correo: nuevo.correo.trim(), rol: nuevo.rol })
  guardandoUsuario.value = false
  if (!r.ok) return void toast(r.error || 'No se pudo crear el usuario', 'err')
  creado.value = r
  toast(`${titleCase(nuevo.nombre)} ya tiene cuenta como ${nombreRol(nuevo.rol)}`, 'ok')
  await cargar()
}

async function copiarClaveTemporal(): Promise<void> {
  try {
    await navigator.clipboard.writeText(creado.value?.clave || '')
    toast('Contraseña copiada', 'ok')
  } catch {
    toast('No se pudo copiar. Copiala a mano.', 'err')
  }
}

async function copiarCodigo(): Promise<void> {
  try {
    await navigator.clipboard.writeText(codigo.value)
    toast('Código copiado', 'ok')
  } catch {
    toast('No se pudo copiar. Copialo a mano: ' + codigo.value, 'err')
  }
}

async function onCambiarRol(u: UsuarioOrg, ev: Event): Promise<void> {
  const sel = ev.target as HTMLSelectElement
  const nuevo = sel.value as Rol
  sel.value = u.role // la fila refleja el rol real hasta que el servidor confirme
  const r = await pedirCambioRol(u, nuevo)
  if (r.confirmar) return
  if (!r.ok) toast(r.error || 'No se pudo cambiar el rol', 'err')
  else toast(`${titleCase(u.full_name || u.email)} ahora es ${nombreRol(nuevo)}`, 'ok')
}

async function onConfirmarAdmin(): Promise<void> {
  const nombre = pendienteAdmin.value ? titleCase(pendienteAdmin.value.usuario.full_name || pendienteAdmin.value.usuario.email) : ''
  const rol = pendienteAdmin.value?.rol || ''
  const r = await confirmarAdmin()
  if (!r.ok) toast(r.error || 'No se pudo cambiar el rol', 'err')
  else toast(`${nombre} ahora es ${nombreRol(rol)}`, 'ok')
}

async function onVerCaja(ev: Event): Promise<void> {
  const chk = ev.target as HTMLInputElement
  const valor = chk.checked
  const r = await guardarVerCaja(valor)
  if (!r.ok) {
    chk.checked = !valor
    toast('No se pudo guardar: ' + (r.error || ''), 'err')
    return
  }
  toast(valor ? 'La secretaría ve la caja' : 'La secretaría deja de ver la caja', 'ok')
}

/** Ficha de profesional de cada cuenta: la asigna la dirección (el médico solo puede elegirla la primera vez). */
const { professionals, cargarProfesionales } = useProfesionales()
const fichas = ref<Record<string, string | null>>({})
const vinculandoId = ref<string | null>(null)

async function cargarVinculos(): Promise<void> {
  if (!esDireccion.value) return
  try {
    const [f] = await Promise.all([cargarFichas(), professionals.value.length ? Promise.resolve() : cargarProfesionales()])
    fichas.value = f
  } catch {
    fichas.value = {}
  }
}

async function onVincular(u: UsuarioOrg, ev: Event): Promise<void> {
  const sel = ev.target as HTMLSelectElement
  const nueva = sel.value || null
  const otra = nueva ? Object.entries(fichas.value).find(([id, p]) => p === nueva && id !== u.id) : undefined
  if (otra) {
    const quien = usuarios.value.find((x) => x.id === otra[0])
    if (!confirm(`Esa ficha ya la tiene ${titleCase(quien?.full_name || quien?.email || 'otra cuenta')}. ¿Vincularla igual a ${titleCase(u.full_name || u.email)}?`)) {
      sel.value = fichas.value[u.id] || ''
      return
    }
  }
  vinculandoId.value = u.id
  const r = await vincularFicha(u.id, nueva)
  vinculandoId.value = null
  if (!r.ok) {
    sel.value = fichas.value[u.id] || ''
    return void toast(r.error || 'No se pudo vincular', 'err')
  }
  fichas.value = { ...fichas.value, [u.id]: nueva }
  toast(nueva ? `${titleCase(u.full_name || u.email)} quedó vinculada a su ficha` : 'Ficha desvinculada', 'ok')
}

watch(tab, (t) => {
  if (t === 'historial') void cargarHistorial()
})

onMounted(() => {
  void cargar()
  void cargarVinculos()
  if (tab.value === 'historial') void cargarHistorial()
})
</script>

<template>
  <div class="usr-raiz">
    <div class="toolbar">
      <div class="usr-titulo">Usuarios y permisos</div>
      <div class="spacer"></div>
      <button class="btn" @click="tab === 'historial' ? cargarHistorial() : cargar()"><Icon name="refrescar" :size="16" /> Actualizar</button>
    </div>
    <div class="adm-layout">
      <div class="adm-sidebar">
        <button v-for="t in TABS" :key="t.id" class="adm-tb" :class="{ active: tab === t.id }" @click="tab = t.id"><Icon :name="t.icon" :size="18" /> {{ t.label }}</button>
      </div>

      <div class="adm-content">
        <!-- ===== Personal ===== -->
        <template v-if="tab === 'personal'">
          <div class="panel">
            <div class="panel-h">Sumar a alguien del equipo</div>
            <div class="panel-c">
              <div class="note note-info">
                1. La persona entra a la web de la clínica y toca <b>"Registrarse"</b>.<br />
                2. Elige <b>"Unirme a una clínica"</b>, escribe este código y pone la contraseña que quiera.<br />
                3. Aparece abajo en la lista. <b>Revisá su rol</b> y cambialo si no corresponde.
              </div>
              <div class="usr-codigo">
                <div>
                  <div class="u-fs-12 u-suave u-fw6">Código de tu clínica</div>
                  <div class="usr-codigo-v">{{ codigo }}</div>
                </div>
                <button class="btn btn-primary" @click="copiarCodigo">Copiar código</button>
              </div>
              <div v-if="esDireccion" class="usr-crear">
                <button class="btn btn-primary" @click="abrirCrearUsuario"><Icon name="mas" :size="16" /> Crear usuario</button>
                <span class="u-fs-13 u-suave">O creale la cuenta vos: le llega la contraseña por correo.</span>
              </div>
            </div>
          </div>


          <div v-if="esDireccion && pendientes.length" class="panel u-mt-14">
            <div class="panel-h">Pedidos para unirse ({{ pendientes.length }})</div>
            <div class="panel-c">
              <div class="usr-nota usr-nota-0">Estas personas se registraron con el código de la clínica. No ven nada hasta que les des acceso. Revisá quién es y elegí su rol.</div>
              <div class="u-scroll-x">
                <table class="audit-table">
                  <thead>
                    <tr>
                      <th>Persona</th>
                      <th>Pidió</th>
                      <th class="usr-w220">Darle el rol</th>
                      <th class="usr-w190"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="s in pendientes" :key="s.id">
                      <td>
                        <b>{{ nombreDe(s) }}</b><br /><span class="u-tenue u-fs-12">{{ s.email }}</span>
                      </td>
                      <td>
                        {{ s.rol ? nombreRol(s.rol) : '—' }}<br /><span v-if="s.fecha" class="u-tenue u-fs-12">{{ fmtDateTime(s.fecha) }}</span>
                      </td>
                      <td>
                        <select v-model="rolElegido[s.id]" class="usr-rol" :aria-label="'Rol para ' + nombreDe(s)">
                          <option v-for="r in roles" :key="r.clave" :value="r.clave">{{ r.nombre }}</option>
                        </select>
                      </td>
                      <td class="u-nowrap">
                        <button class="btn btn-primary" :disabled="procesandoId === s.id" @click="onAprobar(s)">Dar acceso</button>
                        <button class="btn btn-ghost" :disabled="procesandoId === s.id" @click="onRechazar(s)">Rechazar</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="panel u-mt-14">
            <div class="panel-h">Personal registrado ({{ usuarios.length }})</div>
            <div class="panel-c">
              <div v-if="cargando" class="list-empty">Cargando…</div>
              <div v-else-if="error" class="note note-err">{{ error }}</div>
              <div v-else-if="!usuarios.length" class="list-empty">Sin personal registrado.</div>
              <div v-else class="u-scroll-x">
                <table class="audit-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Correo</th>
                      <th class="usr-w240">Rol</th>
                      <th v-if="esDireccion" class="usr-w220">Ficha de profesional</th>
                      <th v-if="esDireccion" class="usr-w140"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="u in usuarios" :key="u.id">
                      <td>
                        <b>{{ titleCase(u.full_name || u.email || '') }}</b>
                        <span v-if="u.id === user?.id" class="u-tenue u-fs-11"> (vos)</span>
                      </td>
                      <td>{{ u.email }}</td>
                      <td>
                        <span v-if="u.id === user?.id || !esDireccion" class="pill-status" :title="u.id === user?.id ? 'Tu rol lo cambia otra persona de dirección' : ''">{{ nombreRol(u.role) }}</span>
                        <select v-else class="usr-rol" :value="u.role" :disabled="guardandoId === u.id" :aria-label="'Rol de ' + (u.full_name || u.email)" @change="onCambiarRol(u, $event)">
                          <option v-if="!clavesRoles.includes(u.role)" :value="u.role" disabled>{{ u.role }} (no válido)</option>
                          <option v-for="r in roles" :key="r.clave" :value="r.clave">{{ r.nombre }}</option>
                        </select>
                      </td>
                      <td v-if="esDireccion">
                        <select class="usr-rol" :value="fichas[u.id] || ''" :disabled="vinculandoId === u.id" :aria-label="'Ficha de profesional de ' + (u.full_name || u.email)" @change="onVincular(u, $event)">
                          <option value="">— Sin ficha —</option>
                          <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
                        </select>
                      </td>
                      <td v-if="esDireccion">
                        <button v-if="u.id !== user?.id" class="btn btn-ghost usr-quitar" :disabled="procesandoId === u.id" @click="pedirQuitarAcceso(u)">Quitar acceso</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="usr-nota">
                Tu propio rol no lo podés cambiar vos: lo cambia otra persona de dirección. La ficha de profesional es la que deja publicar y
                editar el perfil público a su nombre. Cada cambio queda en el historial.
              </div>
            </div>
          </div>

          <div v-if="esDireccion && sinAcceso.length" class="panel u-mt-14">
            <div class="panel-h">Sin acceso ({{ sinAcceso.length }})</div>
            <div class="panel-c">
              <div class="usr-nota usr-nota-0">Personas a las que se les quitó el acceso. No ven nada de la clínica. Podés devolvérselo con el rol que elijas.</div>
              <div class="u-scroll-x">
                <table class="audit-table">
                  <thead>
                    <tr>
                      <th>Persona</th>
                      <th>Tenía</th>
                      <th class="usr-w220">Devolver como</th>
                      <th class="usr-w160"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="s in sinAcceso" :key="s.id">
                      <td>
                        <b>{{ nombreDe(s) }}</b><br /><span class="u-tenue u-fs-12">{{ s.email }}</span>
                      </td>
                      <td>
                        {{ s.rol ? nombreRol(s.rol) : '—' }}<br /><span v-if="s.fecha" class="u-tenue u-fs-12">quitado el {{ fmtDateTime(s.fecha) }}</span>
                      </td>
                      <td>
                        <select v-model="rolElegido[s.id]" class="usr-rol" :aria-label="'Rol para ' + nombreDe(s)">
                          <option v-for="r in roles" :key="r.clave" :value="r.clave">{{ r.nombre }}</option>
                        </select>
                      </td>
                      <td>
                        <button class="btn" :disabled="procesandoId === s.id" @click="onAprobar(s)">Devolver acceso</button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div v-if="esDireccion" class="panel u-mt-14">
            <div class="panel-h">Quién ve el dinero</div>
            <div class="panel-c">
              <NotaAyuda class="u-mb-12">
                En una clínica chica la secretaria cobra y necesita ver la caja; en una más grande suele ser solo de dirección. <b>No es una pantalla que se tapa:</b> con
                el interruptor apagado, la base directamente no le entrega esos datos.
              </NotaAyuda>
              <label class="usr-interruptor">
                <input type="checkbox" :checked="secretariaVeCaja" class="usr-check" @change="onVerCaja" />
                <span
                  ><b>La secretaría puede ver la caja y la facturación</b>
                  <div class="u-fs-12 u-suave">La dirección y el rol Caja las ven siempre. Los médicos siguen viendo los cargos de sus pacientes.</div></span
                >
              </label>
            </div>
          </div>
        </template>

        <!-- ===== Permisos por rol ===== -->
        <template v-else-if="tab === 'roles'">
          <PanelRoles />
        </template>

        <template v-else-if="tab === 'permisos'">
          <NotaAyuda class="u-mb-14">
            Qué tiene cada rol de la clínica, permiso por permiso. Para cambiarlo, editá el rol en <b>Roles</b>; para cambiarle el rol a alguien, andá a <b>Personal</b>.
          </NotaAyuda>
          <div class="usr-filtros">
            <label for="usr-filtro" class="u-fw6 u-fs-13">Ver</label>
            <select id="usr-filtro" v-model="rolFiltro" class="usr-rol usr-rol-filtro">
              <option value="todos">Todos los roles</option>
              <option v-for="r in roles" :key="r.clave" :value="r.clave">{{ r.nombre }}</option>
            </select>
            <span class="usr-leyenda">✓ puede · — no puede</span>
          </div>
          <div v-for="g in grupos" :key="g.grupo" class="panel u-mb-14">
            <div class="panel-h">{{ g.titulo }}</div>
            <div class="panel-c">
              <div class="usr-nota usr-nota-0">{{ g.descripcion }}</div>
              <div class="u-scroll-x">
                <table class="audit-table usr-matriz">
                  <thead>
                    <tr>
                      <th>Permiso</th>
                      <th v-for="r in rolesVisibles" :key="r.clave" class="usr-col">
                        {{ r.nombre }}<span class="usr-cuantos">{{ r.personas }} pers.</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="p in g.permisos" :key="p.clave">
                      <td>
                        {{ p.nombre }}<span v-if="p.descripcion" class="usr-cuantos">{{ p.descripcion }}</span>
                      </td>
                      <td v-for="r in rolesVisibles" :key="r.clave" class="usr-celda" :data-v="String(r.permisos.includes(p.clave))">{{ r.permisos.includes(p.clave) ? '✓' : '—' }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </template>

        <!-- ===== Historial ===== -->
        <template v-else>
          <div class="panel">
            <div class="panel-h">Últimos cambios de permisos</div>
            <div class="panel-c">
              <div v-if="cargandoHistorial" class="list-empty">Cargando…</div>
              <div v-else-if="!historial.length" class="list-empty">Todavía no hay cambios registrados.</div>
              <div v-else class="u-scroll-x">
                <table class="audit-table">
                  <thead>
                    <tr>
                      <th>Cuándo</th>
                      <th>Quién lo hizo</th>
                      <th>Cambio</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="h in historial" :key="h.id">
                      <td class="u-nowrap">{{ fmtDateTime(h.created_at) }}</td>
                      <td>{{ h.user_name ? titleCase(h.user_name) : '—' }}</td>
                      <td>{{ h.detail || h.action }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>

  <Modal :open="creandoUsuario" title="Crear usuario" @update:open="cerrarCrearUsuario">
    <template v-if="!creado">
      <div class="field"><label for="usr-n-nombre">Nombre completo</label><input id="usr-n-nombre" v-model="nuevo.nombre" placeholder="Ej: Ana Pérez" /></div>
      <div class="field"><label for="usr-n-correo">Correo</label><input id="usr-n-correo" v-model="nuevo.correo" type="email" autocomplete="off" placeholder="ana@clinica.cl" /></div>
      <div class="field">
        <label for="usr-n-rol">Rol</label>
        <select id="usr-n-rol" v-model="nuevo.rol">
          <option value="" disabled>Elegí un rol</option>
          <option v-for="r in roles" :key="r.clave" :value="r.clave">{{ r.nombre }}</option>
        </select>
      </div>
      <div class="note note-info u-m-0">El sistema genera una contraseña temporal y se la manda por correo. Al entrar por primera vez la persona tiene que cambiarla.</div>
      <div v-if="nuevoControlTotal" class="note note-err usr-aviso">Ese rol puede gestionar personal y roles: dar y quitar accesos, y cambiar qué puede hacer cada persona.</div>
    </template>
    <template v-else-if="creado.enviado">
      <p class="u-m-0">
        Listo. Le mandamos a <b>{{ nuevo.correo }}</b> un correo con su contraseña temporal. Al entrar por primera vez va a tener que cambiarla.
      </p>
    </template>
    <template v-else>
      <div class="note note-err usr-aviso-clave">{{ creado.motivo }} Pasale esta contraseña temporal a la persona por un medio seguro. <b>No se vuelve a mostrar.</b></div>
      <div class="usr-codigo">
        <div>
          <div class="u-fs-12 u-suave u-fw6">Contraseña temporal de {{ nuevo.correo }}</div>
          <div class="usr-codigo-v usr-clave">{{ creado.clave }}</div>
        </div>
        <button class="btn btn-primary" @click="copiarClaveTemporal">Copiar</button>
      </div>
      <p class="usr-p-fin">Al entrar por primera vez el sistema le va a pedir que elija una contraseña nueva.</p>
    </template>
    <template #footer>
      <div class="spacer"></div>
      <template v-if="!creado">
        <button class="btn btn-ghost" @click="cerrarCrearUsuario">Cancelar</button>
        <button class="btn btn-primary" :disabled="guardandoUsuario" @click="onCrearUsuario">{{ guardandoUsuario ? 'Creando…' : 'Crear usuario' }}</button>
      </template>
      <button v-else class="btn btn-primary" @click="cerrarCrearUsuario">Listo</button>
    </template>
  </Modal>

  <Modal :open="!!pendienteQuitar" title="Quitar acceso" @update:open="cancelarQuitar">
    <p class="u-m-0">
      ¿Quitarle el acceso a <b>{{ pendienteQuitar ? nombreDe(pendienteQuitar) : '' }}</b>?
    </p>
    <p class="usr-p-quitar">
      Deja de ver cualquier dato de la clínica desde ya, aunque tenga la sesión abierta. Lo que cargó (consultas, recetas, cobros) se queda en el sistema. Podés devolverle
      el acceso más tarde.
    </p>
    <div class="field">
      <label for="usr-motivo">Motivo (opcional, queda en el historial)</label>
      <input id="usr-motivo" v-model="motivoQuitar" placeholder="Ej: dejó de trabajar en la clínica" maxlength="200" />
    </div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cancelarQuitar">Cancelar</button>
      <button class="btn btn-danger" :disabled="!!procesandoId" @click="onConfirmarQuitar">Sí, quitar acceso</button>
    </template>
  </Modal>

  <Modal :open="!!confirmarDireccion" title="Dar control total" @update:open="confirmarDireccion = null">
    <p class="u-m-0">
      ¿Darle a <b>{{ confirmarDireccion ? nombreDe(confirmarDireccion) : '' }}</b> acceso como <b>{{ confirmarDireccion ? nombreRol(rolElegido[confirmarDireccion.id]) : '' }}</b>?
    </p>
    <p class="usr-p-sub">Ese rol puede gestionar personal y roles: dar y quitar accesos, y cambiar qué puede hacer cada persona.</p>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="confirmarDireccion = null">Cancelar</button>
      <button class="btn btn-primary" @click="confirmarDireccion && onAprobar(confirmarDireccion)">Sí, dar acceso</button>
    </template>
  </Modal>

  <Modal :open="!!pendienteAdmin" title="Dar control total" @update:open="cancelarAdmin">
    <p class="u-m-0">
      ¿Darle a <b>{{ pendienteAdmin ? titleCase(pendienteAdmin.usuario.full_name || pendienteAdmin.usuario.email) : '' }}</b> el rol
      <b>{{ pendienteAdmin ? nombreRol(pendienteAdmin.rol) : '' }}</b>?
    </p>
    <p class="usr-p-sub">Ese rol puede gestionar personal y roles: dar y quitar accesos, y cambiar qué puede hacer cada persona.</p>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cancelarAdmin">Cancelar</button>
      <button class="btn btn-primary" @click="onConfirmarAdmin">Sí, dar acceso</button>
    </template>
  </Modal>
</template>

<style scoped>
.usr-codigo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 12px;
  padding: 12px 14px;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.usr-codigo-v {
  font-family: monospace;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 2px;
  color: var(--primary-dark);
}
.usr-rol {
  width: 100%;
  padding: 7px 10px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--surface);
}
.usr-nota {
  margin-top: 10px;
  font-size: 12px;
  color: var(--ink-soft);
}
.usr-leyenda {
  font-size: 12px;
  color: var(--ink-soft);
}
.usr-cuantos {
  display: block;
  font-size: 11px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: var(--ink-faint);
}
.usr-col {
  text-align: center !important;
  white-space: nowrap;
}
.usr-quitar {
  color: var(--danger, #b42318);
  padding: 5px 10px;
  font-size: 12.5px;
}
.usr-celda {
  text-align: center;
  font-weight: 700;
}
.usr-celda[data-v='true'] {
  color: var(--primary);
}
.usr-celda[data-v='false'] {
  color: var(--ink-faint);
  font-weight: 400;
}
.usr-celda[data-v='config'] {
  color: #8a5f0b;
}
.usr-raiz{flex:1;min-height:0;display:flex;flex-direction:column}
.usr-titulo{font-family:var(--font-display);font-weight:600;font-size:15px}
.usr-crear{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px}
/* compuesta: debe ganarle a .usr-nota (margin-top:10px) */
.usr-nota.usr-nota-0{margin:0 0 10px}
.usr-w140{width:140px}
.usr-w160{width:160px}
.usr-w190{width:190px}
.usr-w220{width:220px}
.usr-w240{width:240px}
.usr-interruptor{display:flex;gap:10px;align-items:flex-start;cursor:pointer}
.usr-check{margin-top:3px;width:18px;height:18px}
.usr-filtros{display:flex;gap:10px;align-items:center;margin-bottom:12px;flex-wrap:wrap}
.usr-rol-filtro{max-width:260px}
.usr-aviso{margin:10px 0 0}
.usr-aviso-clave{margin:0 0 12px}
/* compuesta: debe ganarle a .usr-codigo-v (letter-spacing:2px) */
.usr-codigo-v.usr-clave{letter-spacing:1px}
.usr-p-fin{margin:12px 0 0;color:var(--ink-soft)}
.usr-p-quitar{margin:10px 0 14px;color:var(--ink-soft)}
.usr-p-sub{margin:10px 0 0;color:var(--ink-soft)}
</style>
