<script setup lang="ts">
/**
 * Listado paginado de hospitalización — igual a `#view-hospitalizacion`/
 * `loadHosp()`/`setAdmStatus()` de index.html:1478-1497 y :8089-8145. El
 * click en una fila abre `FichaAdmision` (igual a `openAdmFicha()`,
 * index.html:8200+) — solo la pestaña "Perfil" tiene contenido real todavía
 * (T4.hosp.1).
 *
 * **Simplificación deliberada:** el original vuelve a pedir todo el listado
 * al servidor en cada tecla de la búsqueda (`oninput="hospPage=1;loadHosp()"`,
 * index.html:1480) aunque el filtro de texto en sí es 100% client-side
 * (`loadHosp()` filtra `all` después de traerlo) — un refetch idéntico
 * desperdiciado en cada tecla. Acá `busqueda` solo dispara el filtro
 * `computed` sobre lo ya cargado, sin red de por medio; el resultado visible
 * (mismas filas filtradas) es idéntico, sin el parpadeo de recarga.
 */
import { onMounted } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { titleCase } from '../../../core/titleCase'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useHospitalizados } from '../composables/useHospitalizados'
import { useIntakeHospitalizacion } from '../composables/useIntakeHospitalizacion'
import { useFichaAdmision } from '../composables/useFichaAdmision'
import ModalIntakeHospitalizacion from '../components/ModalIntakeHospitalizacion.vue'
import FichaAdmision from '../components/FichaAdmision.vue'
import type { Admission } from '../types'

const { cargarProfesionales } = useProfesionales()
const { cargarPacientes } = usePacientes()
const { busqueda, desde, hasta, mostrarDeAlta, pagina, totalPaginas, cargando, filas, filtradas, cargar, cambiarFiltro, paginaAnterior, paginaSiguiente, cambiarEstado } = useHospitalizados()
const { abrir: abrirIntake } = useIntakeHospitalizacion()
const { abrir: abrirFicha } = useFichaAdmision()
const { toast } = useNotify()

onMounted(async () => {
  await Promise.all([cargarProfesionales(), cargarPacientes()])
  await cargar()
})

function cama(a: Admission): string {
  return [a.room, a.bed].filter(Boolean).join(' / ') || '—'
}

/** Igual a `setAdmStatus()` de index.html:8133-8144: confirmar antes de dar de alta. */
async function onCambiarEstado(a: Admission, status: 'activo' | 'alta'): Promise<void> {
  if (status === 'alta' && !confirm('¿Dar de alta a este paciente? Se registrará la fecha de egreso.')) return
  const ok = await cambiarEstado(a.id, status)
  toast(ok ? (status === 'alta' ? '✓ Paciente dado de alta' : 'Paciente reactivado') : 'No se pudo actualizar', ok ? 'ok' : 'err')
}
</script>

<template>
  <div class="hosp-vista">
    <div class="toolbar u-wrap u-gap-8">
      <input v-model="busqueda" class="search-input hosp-buscar" placeholder="Buscar por cédula o nombre…" autocomplete="off" @input="pagina = 1" />
      <div class="hosp-fechas">
        <span>Ingreso desde</span><input v-model="desde" type="date" class="hosp-fecha" @change="cambiarFiltro" />
        <span>hasta</span><input v-model="hasta" type="date" class="hosp-fecha" @change="cambiarFiltro" />
      </div>
      <label class="hosp-alta">
        <input v-model="mostrarDeAlta" type="checkbox" @change="cambiarFiltro" /> Ver dados de alta
      </label>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cargar">Actualizar</button>
      <button class="btn btn-primary" @click="abrirIntake">+ Ingresar paciente</button>
    </div>

    <div class="er-table-wrap">
      <table class="er-table hosp-table">
        <thead>
          <tr>
            <th>Cédula</th>
            <th>Paciente</th>
            <th>Fecha ingreso</th>
            <th>Pieza/Cama</th>
            <th>Diagnóstico</th>
            <th>Médico</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in filas" :key="a.id" class="er-row" @click="abrirFicha(a.id)">
            <td>{{ a.patients?.document || '—' }}</td>
            <td class="hosp-wrap"><b>{{ titleCase(a.patients?.name || '—') }}</b></td>
            <td>{{ fmtDateTime(a.admitted_at) }}</td>
            <td>{{ cama(a) }}</td>
            <td class="hosp-wrap hosp-dx">{{ a.diagnosis || '—' }}</td>
            <td class="hosp-wrap">{{ a.professionals ? titleCase(a.professionals.name) : '—' }}</td>
            <td>
              <div class="hosp-status" @click.stop>
                <span class="green-dot" :style="{ visibility: a.status === 'alta' ? 'visible' : 'hidden' }"></span>
                <select class="hosp-st-sel" :class="{ 'is-alta': a.status === 'alta' }" :value="a.status" @change="onCambiarEstado(a, ($event.target as HTMLSelectElement).value as 'activo' | 'alta')">
                  <option value="activo">Hospitalizado</option>
                  <option value="alta">Alta ✓</option>
                </select>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!cargando && !filtradas.length" class="list-empty">No hay pacientes hospitalizados.</div>
      <div v-if="filtradas.length" class="hosp-pager">
        <span class="hosp-count">Mostrando {{ (pagina - 1) * 50 + 1 }} al {{ Math.min(pagina * 50, filtradas.length) }} de {{ filtradas.length }} registros</span>
        <div class="hosp-pgbtns">
          <button class="btn btn-ghost" :disabled="pagina <= 1" @click="paginaAnterior">‹ Anterior</button>
          <span class="hosp-pgnum">Página {{ pagina }} de {{ totalPaginas }}</span>
          <button class="btn btn-ghost" :disabled="pagina >= totalPaginas" @click="paginaSiguiente">Siguiente ›</button>
        </div>
      </div>
    </div>

    <ModalIntakeHospitalizacion />
    <FichaAdmision />
  </div>
</template>

<style scoped>
.hosp-vista{flex:1;min-height:0;display:flex;flex-direction:column}
.hosp-buscar{max-width:240px;margin:0}
.hosp-fechas{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--ink-soft)}
.hosp-fecha{padding:6px 8px}
.hosp-alta{font-size:12.5px;color:var(--ink-soft);display:flex;align-items:center;gap:6px}
</style>
