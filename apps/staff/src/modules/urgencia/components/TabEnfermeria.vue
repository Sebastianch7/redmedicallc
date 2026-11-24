<script setup lang="ts">
/**
 * "Enfermería" — igual a `enfermeriaBodyHTML()`/`loadEnfermeriaTab()` de
 * index.html:7632-7669: 3 columnas con escalas, catéteres, signos vitales
 * (solo lectura), medicamentos y exámenes indicados por el médico (solo
 * lectura), procedimientos/muestras y evolución de enfermería.
 *
 * La evolución de enfermería es de **solo lectura** acá — igual que el
 * original, que redirige a "Menú enfermería → Evolución de enfermería" para
 * agregar una entrada; esa pantalla es un módulo aparte (rol `enfermeria`,
 * fuera de esta ficha) que todavía no está migrado.
 *
 * Balance hídrico y cirugías, mencionados en el título de la tarea que creó
 * este componente (T4.urg.7), **no** se migran acá: en el original no son
 * parte de esta pestaña — viven en `menuEnf()`/`pane-cirugias`, exclusivos
 * de la ficha de Hospitalización (index.html:8358-8646); se migran con
 * T4.hosp.4 reusando el mismo patrón (`fluid_balance`/`surgeries` también
 * usan `encCol()`/`encLink()`), sin necesidad de tocar este componente.
 *
 * **Genérico por `Encuentro` desde T4.hosp.2** — recibe `enc`/`profId` por
 * prop en vez de leerlos de `useFichaER()`, así lo puede montar también la
 * ficha de Hospitalización (`enc.kind==='adm'`) para su pestaña "Ficha
 * enfermería", que en el original es *literalmente* la misma función
 * (`admTab()` llama a `loadEnfermeriaTab()` para `name==='enfermeria'` en
 * las dos fichas, index.html:8497) — sin duplicar nada acá.
 */
import { ref } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import type { Encuentro } from '@redmedica/domain-encuentro'
import PanelVitales from './PanelVitales.vue'
import PanelEscalas from './PanelEscalas.vue'
import PanelCateteres from './PanelCateteres.vue'
import PanelMedicamentosEnfermeria from './PanelMedicamentosEnfermeria.vue'
import PanelExamenesEnfermeria from './PanelExamenesEnfermeria.vue'
import PanelNotas from './PanelNotas.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

defineProps<{ enc: Encuentro; profId: string | null }>()

const panelCateteres = ref<InstanceType<typeof PanelCateteres> | null>(null)
</script>

<template>
  <div class="er-pane">
    <div class="ff-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Últimos indicadores (escalas)</div>
          <div class="panel-c"><PanelEscalas :enc="enc" /></div>
        </div>
        <div class="panel">
          <div class="panel-h">Catéteres / dispositivos <button class="ph-btn" @click="panelCateteres?.abrir()">+ Agregar</button></div>
          <div class="panel-c"><PanelCateteres ref="panelCateteres" :enc="enc" /></div>
        </div>
        <div class="panel">
          <div class="panel-h">Signos vitales</div>
          <div class="panel-c"><PanelVitales :enc="enc" read-only /></div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h"><Icon name="receta" :size="14" /> Medicamentos del paciente (indicados por el médico)</div>
          <div class="panel-c"><PanelMedicamentosEnfermeria :enc="enc" /></div>
        </div>
        <div class="panel">
          <div class="panel-h">Exámenes solicitados por el médico</div>
          <div class="panel-c"><PanelExamenesEnfermeria :enc="enc" /></div>
        </div>
        <div class="panel">
          <div class="panel-h">Procedimientos y muestras</div>
          <div class="panel-c"><PanelNotas :enc="enc" kind="procedimiento" :prof-id="profId" /></div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h"><Icon name="editar" :size="14" /> Evolución de enfermería</div>
          <div class="panel-c">
            <PanelNotas :enc="enc" kind="enfermeria" :prof-id="profId" read-only />
            <NotaAyuda class="u-mt-10">Para agregar una evolución, andá al <b>Menú enfermería → Evolución de enfermería</b>.</NotaAyuda>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
