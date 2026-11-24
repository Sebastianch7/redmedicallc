<script setup lang="ts">
/**
 * Crear o editar un rol: nombre y permisos, agrupados como en el catálogo
 * (pantallas, pestañas de Administración, datos que protege la base). Al
 * guardar, si el rol tiene gente, se muestra antes a cuántas personas afecta
 * y qué se agrega o se quita.
 */
import { computed, ref, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { agruparCatalogo, diferencias, PERMISO_GESTION, type PermisoCatalogo, type RolClinica } from '../permisos'
import { useUsuarios } from '../composables/useUsuarios'

/** `nuevo`: crear (opcionalmente copiando `copiarDe`); un rol: editarlo. */
const props = defineProps<{ rol: RolClinica | null; nuevo: boolean; copiarDe: RolClinica | null }>()
const emit = defineEmits<{ cerrar: [] }>()
const { catalogo, crearRol, guardarRol } = useUsuarios()
const { toast } = useNotify()

const abierto = computed(() => props.nuevo || !!props.rol)
const nombre = ref('')
const elegidos = ref<Set<string>>(new Set())
const filtro = ref('')
const guardando = ref(false)
const confirmando = ref(false)

watch(
  () => [props.rol, props.nuevo, props.copiarDe] as const,
  () => {
    if (!abierto.value) return
    const base = props.rol || props.copiarDe
    nombre.value = props.rol ? props.rol.nombre : props.copiarDe ? props.copiarDe.nombre + ' (copia)' : ''
    elegidos.value = new Set(base?.permisos || [])
    filtro.value = ''
    confirmando.value = false
  },
  { immediate: true }
)

const grupos = computed(() => agruparCatalogo(catalogo.value, filtro.value))
const cambios = computed(() => diferencias(props.rol?.permisos || props.copiarDe?.permisos || [], [...elegidos.value]))
const porClave = computed(() => Object.fromEntries(catalogo.value.map((p) => [p.clave, p])))
const titulo = computed(() => (props.rol ? 'Editar rol' : props.copiarDe ? `Nuevo rol (copia de ${props.copiarDe.nombre})` : 'Nuevo rol'))

function alternar(clave: string, on: boolean): void {
  const s = new Set(elegidos.value)
  if (on) s.add(clave)
  else s.delete(clave)
  elegidos.value = s
}

function todosDelGrupo(permisos: PermisoCatalogo[], on: boolean): void {
  const s = new Set(elegidos.value)
  for (const p of permisos) {
    if (on) s.add(p.clave)
    else s.delete(p.clave)
  }
  elegidos.value = s
}

function nombres(claves: string[]): string {
  return claves.map((c) => porClave.value[c]?.nombre || c).join(', ')
}

async function onGuardar(): Promise<void> {
  const n = nombre.value.trim()
  if (!n) return void toast('Poné un nombre al rol', 'err')
  // Con gente asignada, primero se muestra el resumen y se confirma.
  if (props.rol && props.rol.personas > 0 && !confirmando.value && (cambios.value.agregados.length || cambios.value.quitados.length)) {
    confirmando.value = true
    return
  }
  guardando.value = true
  try {
    let clave = props.rol?.clave
    if (!clave) {
      const c = await crearRol(n, props.copiarDe?.clave ?? null)
      if (!c.ok || !c.clave) return void toast(c.error || 'No se pudo crear el rol', 'err')
      clave = c.clave
    }
    const r = await guardarRol(clave, n, [...elegidos.value])
    if (!r.ok) return void toast(r.error || 'No se pudo guardar', 'err')
    toast(props.rol ? `Rol "${n}" guardado` : `Rol "${n}" creado`, 'ok')
    emit('cerrar')
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <Modal :open="abierto" :title="titulo" size="xl" @update:open="emit('cerrar')">
    <div class="field rol-campo"><label for="rol-nombre">Nombre del rol</label><input id="rol-nombre" v-model="nombre" maxlength="60" placeholder="Ej: Médico residente, Recepción con caja…" /></div>

    <div v-if="confirmando" class="note note-err u-mb-12">
      <b>Este cambio afecta a {{ rol?.personas }} persona(s) con este rol,</b> desde su próxima acción.
      <div v-if="cambios.agregados.length" class="u-mt-6"><b>Se agrega:</b> {{ nombres(cambios.agregados) }}</div>
      <div v-if="cambios.quitados.length" class="u-mt-4"><b>Se quita:</b> {{ nombres(cambios.quitados) }}</div>
      <div class="u-mt-6">Tocá "Guardar" otra vez para confirmar.</div>
    </div>

    <input v-model="filtro" class="search-input rol-buscar" placeholder="Buscar un permiso…" aria-label="Buscar un permiso" />
    <div v-for="g in grupos" :key="g.grupo" class="panel u-mb-12">
      <div class="panel-h">
        {{ g.titulo }}
        <span>
          <button type="button" class="ph-btn" @click="todosDelGrupo(g.permisos, true)">Todos</button>
          <button type="button" class="ph-btn" @click="todosDelGrupo(g.permisos, false)">Ninguno</button>
        </span>
      </div>
      <div class="panel-c">
        <div class="rol-nota">{{ g.descripcion }}</div>
        <div class="rol-grid">
          <label v-for="p in g.permisos" :key="p.clave" class="rol-perm" :class="{ on: elegidos.has(p.clave), clave: p.clave === PERMISO_GESTION }">
            <input type="checkbox" :checked="elegidos.has(p.clave)" @change="alternar(p.clave, ($event.target as HTMLInputElement).checked)" />
            <span>
              <b>{{ p.nombre }}</b>
              <span v-if="p.descripcion" class="rol-desc">{{ p.descripcion }}</span>
            </span>
          </label>
        </div>
      </div>
    </div>
    <div v-if="!grupos.length" class="doc-empty">Ningún permiso coincide con la búsqueda.</div>

    <template #footer>
      <span class="rol-nota u-m-0">{{ elegidos.size }} permiso(s) elegidos</span>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="emit('cerrar')">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">{{ confirmando ? 'Confirmar y guardar' : 'Guardar' }}</button>
    </template>
  </Modal>
</template>

<style scoped>
.rol-nota {
  font-size: 12px;
  color: var(--ink-soft);
  margin-bottom: 10px;
}
.rol-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 6px;
}
.rol-perm {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 7px 9px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 13px;
}
.rol-perm.on {
  border-color: var(--primary);
  background: var(--primary-tint);
}
.rol-perm.clave b {
  color: var(--danger);
}
.rol-perm input {
  margin-top: 2px;
  flex: none;
}
.rol-desc {
  display: block;
  font-size: 11.5px;
  color: var(--ink-soft);
  font-weight: 400;
}
.rol-campo{max-width:420px}
.rol-buscar{max-width:360px}
</style>
