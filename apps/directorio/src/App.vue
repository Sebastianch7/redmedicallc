<script setup lang="ts">
/** Shell persistente de medicos.html (barra/hero/cifras/pie) — igual a líneas 201-236,326-383. */
import { computed, onMounted } from 'vue'
import { PORTAL_URL } from '@redmedica/supabase-client'
import { BrandLogo, EspecialidadIcon, MarcaIcon } from '@redmedica/ui-kit'
import { sb } from './core/supabase'
import { usePortada } from './composables/usePortada'
import { useDestacados } from './composables/useDestacados'
import { useBusqueda } from './composables/useBusqueda'
import { usePrevision } from './composables/usePrevision'
import Portada from './views/Portada.vue'
import Resultados from './views/Resultados.vue'
import PerfilMedico from './views/PerfilMedico.vue'

const { datos, cargar: cargarPortada } = usePortada()
const { cargar: cargarDestacados } = useDestacados()
const {
  q,
  especialidad,
  ciudad,
  vista,
  buscando,
  especialidadesFiltro,
  ciudadesFiltro,
  cargarFiltros,
  buscar,
  buscarEspecialidad,
  verOnline,
  volverAPortada,
} = useBusqueda()
/** Previsión junto a especialidad y ciudad: los precios que se ven son los que le corresponden. */
const { previsiones, mia, cargar: cargarPrevisiones, elegir: elegirPrevision } = usePrevision()

/** Igual a pintarCifras() en medicos.html:469-480. */
const cifrasItems = computed(() => {
  const c = datos.value?.cifras || {}
  return [
    [c.medicos, c.medicos === 1 ? 'profesional' : 'profesionales'],
    [c.especialidades, 'especialidades'],
    [c.estados, c.estados === 1 ? 'estado' : 'estados'],
    [c.clinicas, c.clinicas === 1 ? 'clínica' : 'clínicas'],
    [c.opiniones, 'opiniones de pacientes'],
  ] as const
})

/** Igual a pintarSugeridas() en medicos.html:482-488 (top 4 especialidades + "solo videollamada"). */
const sugeridas = computed(() => (datos.value?.especialidades || []).slice(0, 4))

async function onSubmitBuscar() {
  await buscar()
}

/** Igual a irA(id) en medicos.html:543 — si hace falta, primero vuelve a la portada. */
function irA(id: string) {
  if (vista.value !== 'portada') volverAPortada()
  requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

onMounted(() => {
  console.info('[directorio] cliente Supabase listo:', Boolean(sb))
  cargarPortada().then(() => {
    if (datos.value?.ok) cargarDestacados()
  })
  cargarFiltros()
  void cargarPrevisiones()
})
</script>

<template>
  <div class="barra">
    <div class="in">
      <div class="marca"><BrandLogo :alto="33" :compacto="520" /></div>
      <nav>
        <a class="enl opc" href="#profesionales">¿Sos profesional?</a>
        <a class="enl" :href="PORTAL_URL">Entrar</a>
        <a :href="PORTAL_URL"><button class="btn">Crear cuenta</button></a>
      </nav>
    </div>
  </div>

  <div class="hero">
    <div class="in">
      <div class="gratis">✓ Buscar y agendar no te cuesta nada</div>
      <h1>Encontrá tu médico y mirá cuándo tiene libre</h1>
      <p class="baja">
        Disponibilidad real, opiniones escritas por pacientes que se atendieron de verdad, y
        consulta por videollamada si no podés moverte.
      </p>

      <form class="busca" autocomplete="off" @submit.prevent="onSubmitBuscar">
        <input v-model="q" placeholder="Nombre, especialidad o motivo. Ej.: cardiólogo" />
        <select v-model="especialidad">
          <option value="">Toda especialidad</option>
          <option v-for="e in especialidadesFiltro" :key="e" :value="e">{{ e }}</option>
        </select>
        <select v-model="ciudad">
          <option value="">Toda ciudad</option>
          <option v-for="c in ciudadesFiltro" :key="c" :value="c">{{ c }}</option>
        </select>
        <select :value="mia" aria-label="Tu previsión" @change="elegirPrevision(($event.target as HTMLSelectElement).value)">
          <option value="">Tu previsión</option>
          <option v-for="p in previsiones" :key="p.codigo" :value="p.codigo">{{ p.nombre }}</option>
        </select>
        <button class="btn" type="submit" :disabled="buscando">Buscar</button>
      </form>

      <div class="sugeridas">
        <button
          v-for="e in sugeridas"
          :key="e.nombre"
          type="button"
          class="sug"
          @click="buscarEspecialidad(e.nombre)"
        >
          <EspecialidadIcon :nombre="e.nombre" :size="16" /> {{ e.nombre }}
        </button>
        <button type="button" class="sug" @click="verOnline">
          <MarcaIcon name="red-y-conexion/videollamada" :size="16" /> Solo videollamada
        </button>
      </div>
    </div>
  </div>

  <div class="cifras">
    <div class="in">
      <div v-if="!datos" class="cargando app-cargando">
        Cargando…
      </div>
      <template v-else>
        <div v-for="[n, t] in cifrasItems" :key="t" class="cifra">
          <b>{{ n || 0 }}</b><span>{{ t }}</span>
        </div>
        <div class="cifras-pie">Cifras de hoy, contadas sobre la red real.</div>
      </template>
    </div>
  </div>

  <div class="in" v-show="vista === 'resultados'">
    <Resultados />
  </div>

  <div v-show="vista === 'portada'">
    <Portada />
  </div>

  <footer>
    <div class="in">
      <div class="pie-cols">
        <div>
          <h4>RedMédica</h4>
          <ul>
            <li><a :href="PORTAL_URL">Entrar a mi cuenta</a></li>
            <li><a href="#profesionales">Para profesionales</a></li>
            <li><a href="#" @click.prevent="volverAPortada">Buscar médico</a></li>
          </ul>
        </div>
        <div>
          <h4>Para pacientes</h4>
          <ul>
            <li><a href="#" @click.prevent="volverAPortada">Especialidades</a></li>
            <li><a href="#" @click.prevent="verOnline">Atención por videollamada</a></li>
            <li>
              <a href="#" @click.prevent="irA('opiniones')">Opiniones</a>
            </li>
          </ul>
        </div>
        <div>
          <h4>Cómo funciona</h4>
          <ul>
            <li>Buscar y agendar es gratis</li>
            <li>La consulta la cobra el profesional</li>
            <li>Tu historia queda con vos</li>
          </ul>
        </div>
      </div>
      <div class="legal">
        <b
          >RedMédica te conecta con profesionales de la salud. No damos diagnóstico, indicaciones
          ni tratamiento:</b
        >
        quien te atiende y guía tu atención es tu médico. En una emergencia, no uses esta página:
        llamá a emergencias o andá al centro de salud más cercano.<br /><br />
        Los perfiles marcados como <b>DESTACADO</b> pagan una membresía que los ubica primero, con
        un máximo de dos por búsqueda y solo si tienen el perfil completo. El resto se ordena por
        la puntuación de sus pacientes. Las opiniones las escriben pacientes que tuvieron una
        consulta registrada con ese profesional, y se publican con el nombre parcialmente oculto.
      </div>
    </div>
  </footer>

  <PerfilMedico />
</template>

<style scoped>
.app-cargando{grid-column:1/-1;text-align:center}
</style>
