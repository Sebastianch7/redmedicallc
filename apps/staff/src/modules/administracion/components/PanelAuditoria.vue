<script setup lang="ts">
/**
 * "Auditoría" — igual al bloque `admp-auditoria` de `loadAudit()`
 * (index.html:10539-10558): registro inmodificable de accesos y cambios.
 * Además del original: un filtro de texto sobre las 300 filas cargadas.
 */
import { computed, onMounted, ref } from 'vue'
import { fmtDateTime } from '@redmedica/date-utils'
import { nombreRol } from '../../../core/roleAccess'
import { cargarAuditoria, type FilaAuditoria } from '../api'
import { textoAuditoria } from '../auditoria/textos'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const filas = ref<FilaAuditoria[]>([])
const cargando = ref(true)
const error = ref(false)
const filtro = ref('')

const filasConTexto = computed(() => filas.value.map((a) => ({ ...a, t: textoAuditoria(a) })))
const visibles = computed(() => {
  const q = filtro.value.trim().toLowerCase()
  if (!q) return filasConTexto.value
  return filasConTexto.value.filter((a) => [a.user_name, a.t.texto, a.t.campos, a.patients?.name].some((v) => v && v.toLowerCase().includes(q)))
})

onMounted(async () => {
  try {
    filas.value = await cargarAuditoria()
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
})
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando registro…</div>
  <div v-else-if="error" class="doc-empty">No se pudo cargar el registro.</div>
  <template v-else>
    <NotaAyuda class="u-mb-14">
      Registro <b>inmodificable</b> de accesos y cambios. No se puede editar ni borrar — cada acción queda con el nombre y rol de quien la hizo, y la fecha/hora del servidor.
    </NotaAyuda>
    <input v-model="filtro" class="search-input aud-filtro" placeholder="Filtrar por persona, acción o paciente…" aria-label="Filtrar el registro de auditoría" />
    <div class="card">
      <div class="card-c u-p-0 u-scroll-x">
        <table class="audit-table">
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Acción</th>
              <th>Paciente</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in visibles" :key="a.id">
              <td class="u-nowrap">{{ fmtDateTime(a.created_at) }}</td>
              <td>
                <b>{{ a.user_name || '—' }}</b>
              </td>
              <td>
                <span class="role-badge">{{ nombreRol(a.user_role) || '—' }}</span>
              </td>
              <td>
                {{ a.t.texto }}<span v-if="a.t.campos" class="u-suave u-fs-12"> ({{ a.t.campos }})</span>
              </td>
              <td>{{ a.patients?.name || '—' }}</td>
            </tr>
            <tr v-if="!visibles.length">
              <td colspan="5" class="aud-vacio">{{ filas.length ? 'Nada coincide con el filtro.' : 'Todavía no hay registros de auditoría.' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </template>
</template>

<style scoped>
.aud-filtro{max-width:360px}
.aud-vacio{text-align:center;color:var(--ink-soft);padding:24px}
</style>
