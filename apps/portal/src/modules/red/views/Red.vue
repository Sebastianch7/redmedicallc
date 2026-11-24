<script setup lang="ts">
/**
 * Igual a `vistaRedBase()`/`cargarRed()`/`filtrarRed()`/`pintarEspecialidades()`
 * de portal.html:2033-2170.
 */
import { onMounted, watch } from 'vue'
import Icon from '../../../core/Icon.vue'
import { ir } from '../../../core/estado'
import { useRed } from '../composables/useRed'
import { useAgendaCorta } from '../composables/useAgendaCorta'
import { useDestacadosRed } from '../composables/useDestacadosRed'
import EspecialidadCard from '../components/EspecialidadCard.vue'
import TarjetaMedicoRed from '../components/TarjetaMedicoRed.vue'
import BloqueDestacadosRed from '../components/BloqueDestacadosRed.vue'
import SelectorPrevision from '../../../components/SelectorPrevision.vue'
import { usePrevision } from '../../../core/prevision'

const {
  red,
  q,
  estado,
  especialidadElegida,
  cargando,
  error,
  teleTope,
  especialidadesOrdenadas,
  enBusqueda,
  medicosFiltrados,
  notaEspecialidad,
  cargar,
  buscarConDemora,
  elegirEspecialidad,
  volverEspecialidades,
  limpiarBusqueda,
} = useRed()
const { cargar: cargarAgendas } = useAgendaCorta()
const { destacados, cargar: cargarDestacados } = useDestacadosRed()
const { mia, cargarTarifas } = usePrevision()

// El precio de cada médico visible, según la previsión elegida (cambia al cambiar la previsión).
watch(
  () => [medicosFiltrados.value.map((x) => x.id).join(','), mia.value],
  () => void cargarTarifas(medicosFiltrados.value.map((x) => x.id)),
  { immediate: true }
)

const totalMedicos = () => (red.value?.medicos || []).length

// Igual al final de filtrarRed(): los horarios y destacados se piden
// después de definir la lista visible, no antes.
watch(especialidadElegida, () => {
  if (!especialidadElegida.value) return
  const ids = medicosFiltrados.value.map((x) => x.id)
  cargarAgendas(ids)
  cargarDestacados(ids)
})

function alcanzoTope(): boolean {
  return Boolean(teleTope.value && teleTope.value.usadas >= teleTope.value.tope)
}

onMounted(() => cargar())
</script>

<template>
  <div class="aviso info">Te conecta con médicos de <b>otras clínicas</b>. Ellos <b>no ven tu historia clínica</b>: solo lo que vos les cuentes.</div>

  <SelectorPrevision />

  <div class="buscador">
    <input v-model="q" type="search" placeholder="Buscar por nombre, especialidad o clínica" autocomplete="off" @input="buscarConDemora" />
    <select v-model="estado" @change="cargar">
      <option value="">Todo el país</option>
      <option v-for="e in red?.estados || []" :key="e.codigo" :value="e.codigo">{{ e.nombre }} ({{ e.cuantos }})</option>
    </select>
  </div>

  <div v-if="cargando && !red" class="cargando">Cargando la red…</div>
  <div v-else-if="error" class="aviso err">{{ error }}</div>
  <template v-else-if="red">
    <template v-if="!especialidadElegida">
      <div class="sec-tit">
        ¿Qué especialista buscás? <span class="fw5 t-tenue">· {{ totalMedicos() }} {{ totalMedicos() === 1 ? 'médico' : 'médicos' }}</span>
      </div>
      <div v-if="especialidadesOrdenadas.length" class="esp-grid">
        <EspecialidadCard v-for="e in especialidadesOrdenadas" :key="e.nombre" :especialidad="e" @elegir="elegirEspecialidad" />
      </div>
      <div v-else class="vacio"><span class="ic"><Icon name="red" :size="30" /></span>No hay médicos disponibles en ese estado. Probá con "Todo el país".</div>
    </template>

    <template v-else>
      <button v-if="!enBusqueda" class="btn btn-fant btn-sm mb-85" @click="volverEspecialidades">‹ Cambiar especialidad</button>

      <div v-if="alcanzoTope()" class="aviso warn">
        Ya tenés <b>{{ teleTope!.usadas }} videollamadas pendientes</b>, que es el máximo. Para agendar otra, cancelá alguna primero.
        <button class="btn btn-sec btn-sm btn-full mt-60" @click="ir('teleconsultas')">Ver mis videollamadas</button>
      </div>

      <div class="sec-tit">
        <template v-if="enBusqueda">Resultados</template>
        <template v-else>{{ especialidadElegida }}</template>
        <span class="fw5 t-tenue">· {{ medicosFiltrados.length }} {{ medicosFiltrados.length === 1 ? 'médico' : 'médicos' }}</span>
      </div>
      <div v-if="notaEspecialidad" class="aviso info fs-82">{{ notaEspecialidad }}</div>

      <BloqueDestacadosRed :destacados="destacados" />

      <div v-if="medicosFiltrados.length" class="red-lista">
        <TarjetaMedicoRed v-for="m in medicosFiltrados" :key="m.id" :medico="m" />
      </div>
      <div v-else class="vacio">
        <span class="ic"><Icon name="buscar" :size="30" /></span>
        Ningún médico coincide. Probá con menos palabras o mirá todas las especialidades.
        <button class="btn btn-sec btn-sm btn-full mt-70" @click="limpiarBusqueda">Ver todas las especialidades</button>
      </div>
    </template>
  </template>
</template>
