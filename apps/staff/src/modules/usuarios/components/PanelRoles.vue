<script setup lang="ts">
/**
 * Pestaña "Roles" — los roles de la clínica: los 9 predefinidos (editables)
 * y los creados por la clínica. Crear, duplicar, editar permisos y eliminar
 * (solo si nadie lo tiene). La base impide dejar a la clínica sin quien
 * gestione personal y roles.
 */
import { ref } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { useUsuarios } from '../composables/useUsuarios'
import { daControlTotal, type RolClinica } from '../permisos'
import ModalRol from './ModalRol.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { roles, eliminarRol } = useUsuarios()
const { toast } = useNotify()

const editando = ref<RolClinica | null>(null)
const nuevo = ref(false)
const copiarDe = ref<RolClinica | null>(null)

function crear(base: RolClinica | null): void {
  editando.value = null
  copiarDe.value = base
  nuevo.value = true
}

function cerrar(): void {
  editando.value = null
  nuevo.value = false
  copiarDe.value = null
}

async function onEliminar(r: RolClinica): Promise<void> {
  if (!confirm(`¿Eliminar el rol "${r.nombre}"?`)) return
  const res = await eliminarRol(r.clave)
  if (!res.ok) toast(res.error || 'No se pudo eliminar', 'err')
  else toast(`Rol "${r.nombre}" eliminado`, 'ok')
}
</script>

<template>
  <NotaAyuda class="u-mb-14">
    Cada persona tiene <b>un rol</b>, y el rol define lo que puede ver y hacer. Podés editar los roles predefinidos o crear los tuyos (por ejemplo "Médico residente" que no receta). Los cambios
    valen para todas las personas con ese rol desde su próxima acción, y el sistema los hace cumplir.
  </NotaAyuda>
  <button class="btn btn-primary u-mb-14" @click="crear(null)"><Icon name="mas" :size="16" /> Nuevo rol</button>
  <div class="card">
    <div class="card-c u-p-0 u-scroll-x">
      <table class="audit-table">
        <thead>
          <tr>
            <th>Rol</th>
            <th>Personas</th>
            <th>Permisos</th>
            <th class="roles-w260"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in roles" :key="r.clave">
            <td>
              <b>{{ r.nombre }}</b>
              <span v-if="r.predefinido" class="pill-status roles-pill">predefinido</span>
              <span v-if="daControlTotal(r)" class="pill-status roles-pill-peligro">gestiona personal</span>
            </td>
            <td>{{ r.personas }}</td>
            <td>{{ r.permisos.length }}</td>
            <td class="roles-acc">
              <button class="btn btn-ghost roles-btn" @click="editando = r">Editar</button>
              <button class="btn btn-ghost roles-btn" title="Crear un rol nuevo a partir de este" @click="crear(r)">Duplicar</button>
              <button class="btn btn-ghost roles-btn-peligro" :disabled="r.personas > 0" :title="r.personas > 0 ? 'Tiene gente asignada' : 'Eliminar'" @click="onEliminar(r)">
                Eliminar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <ModalRol :rol="editando" :nuevo="nuevo" :copiar-de="copiarDe" @cerrar="cerrar" />
</template>

<style scoped>
.roles-w260{width:260px}
.roles-pill{margin-left:6px}
.roles-pill-peligro{margin-left:6px;color:var(--danger)}
.roles-acc{white-space:nowrap;text-align:right}
/* (0,3,0): debe ganarle a .btn (padding) y a .btn-ghost:hover (color) */
.btn.roles-btn{padding:4px 10px}
.btn.roles-btn-peligro{padding:4px 10px;color:var(--danger)}
</style>
