<script setup lang="ts">
/**
 * "Elegí qué descargar" — igual a `abrirDescarga()` de portal.html:1446-1497
 * (la caja de checkboxes armada por `caja()`/`grupo()`). Antes bajaba todo
 * junto; se eligió separar por tipo/clínica/especialidad para que, por
 * ejemplo, un paciente que le muestra algo a un dermatólogo no tenga que
 * entregarle también su historia psiquiátrica — regla de negocio del
 * original, no una decisión de esta migración.
 */
import { computed, ref, watch } from 'vue'
import { useHistoriaUnificada } from '../core/historia'
import { useDescarga, H_TIPOS } from '../core/useDescarga'

const { historia } = useHistoriaUnificada()
const { abierta, preset, cerrar, bajarSeleccion } = useDescarga()

const tiposSeleccionados = ref<string[]>([])
const clinicasSeleccionadas = ref<string[]>([])
const especialidadesSeleccionadas = ref<string[]>([])

const tiposPresentes = computed(() => {
  const h = historia.value
  if (!h) return []
  return H_TIPOS.filter(([k]) => (k === 'antecedentes' ? true : (h.eventos || []).some((e) => e.tipo === k)))
})
const clinicasDisponibles = computed(() => {
  const h = historia.value
  if (!h) return []
  return [...new Set((h.eventos || []).map((e) => e.clinica).filter(Boolean))].sort()
})
const especialidadesDisponibles = computed(() => {
  const h = historia.value
  if (!h) return []
  return [...new Set((h.eventos || []).map((e) => e.especialidad).filter((s): s is string => Boolean(s)))].sort()
})

watch(abierta, (v) => {
  if (!v) return
  tiposSeleccionados.value = tiposPresentes.value.filter(([k]) => !preset.value || preset.value === k).map(([k]) => k)
  clinicasSeleccionadas.value = [...clinicasDisponibles.value]
  especialidadesSeleccionadas.value = ['__todas', ...especialidadesDisponibles.value]
})

function onDescargar(): void {
  bajarSeleccion(tiposSeleccionados.value, clinicasSeleccionadas.value, especialidadesSeleccionadas.value)
}
</script>

<template>
  <div
    v-if="abierta"
    class="ov-fondo"
    @click.self="cerrar"
  >
    <div class="ov-caja">
      <h3 class="desc-tit">Elegí qué descargar</h3>
      <p class="desc-intro">
        Solo se incluye lo que marques. El archivo es tuyo y lo podés mostrar a quien quieras.
      </p>

      <div class="sec-tit">Qué incluir</div>
      <div class="card">
        <label
          v-for="[k, t] in tiposPresentes"
          :key="k"
          class="desc-op"
        >
          <input v-model="tiposSeleccionados" type="checkbox" :value="k" class="check" />
          <span>{{ t }}</span>
        </label>
      </div>

      <template v-if="clinicasDisponibles.length > 1">
        <div class="sec-tit">De qué clínicas</div>
        <div class="card">
          <label
            v-for="c in clinicasDisponibles"
            :key="c"
            class="desc-op"
          >
            <input v-model="clinicasSeleccionadas" type="checkbox" :value="c" class="check" />
            <span>{{ c }}</span>
          </label>
        </div>
      </template>

      <template v-if="especialidadesDisponibles.length > 1">
        <div class="sec-tit">De qué especialidad</div>
        <div class="card">
          <label class="desc-op">
            <input
              v-model="especialidadesSeleccionadas"
              type="checkbox"
              value="__todas"
              class="check"
            />
            <span>Todas las especialidades</span>
          </label>
          <label
            v-for="s in especialidadesDisponibles"
            :key="s"
            class="desc-op"
          >
            <input
              v-model="especialidadesSeleccionadas"
              type="checkbox"
              :value="s"
              class="check"
            />
            <span>{{ s }}</span>
          </label>
        </div>
      </template>

      <button class="btn btn-full mt-100" @click="onDescargar">Descargar lo elegido</button>
      <button class="btn btn-fant btn-full mt-50" @click="cerrar">Cancelar</button>
    </div>
  </div>
</template>

<style scoped>
.desc-tit{font-family:var(--display);font-size:1.25rem;margin-bottom:.3rem}
.desc-intro{font-size:.85rem;color:var(--gris);margin-bottom:.4rem}
.desc-op{display:flex;align-items:center;gap:.6rem;padding:.5rem 0;font-size:.9rem;font-weight:500}
</style>
