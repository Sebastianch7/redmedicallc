<script setup lang="ts">
/**
 * "Evolución médica" — última pestaña que quedaba pendiente de T4.hosp.1,
 * igual al `pane-evolucion` de index.html:8305-8356 (5 sub-pestañas:
 * Evolución/Medicamentos e infusiones/Órdenes/Invasivos/Antecedentes).
 * Reusa directo los paneles ya genéricos por `Encuentro` de
 * `modules/urgencia` (`PanelNotas`/`PanelMedicamentos`/`PanelOrdenesExamen`/
 * `PanelCateteres`) — mismo patrón de T4.hosp.2. La única pieza nueva es
 * "Antecedentes" (`PanelAntecedentes.vue`), que no existe en Urgencia.
 *
 * **Simplificación deliberada:** el original separa "Agregar evolución" (a
 * la izquierda) de "Ver evolución médica" (a la derecha) en dos paneles;
 * `PanelNotas.vue` ya combina lista + alta en uno solo desde T4.urg.2 — se
 * usa tal cual, un panel en vez de dos, mismo dato y mismo mecanismo de guardado.
 */
import { ref } from 'vue'
import PanelNotas from '../../urgencia/components/PanelNotas.vue'
import PanelMedicamentos from '../../urgencia/components/PanelMedicamentos.vue'
import PanelOrdenesExamen from '../../urgencia/components/PanelOrdenesExamen.vue'
import { useIndicaciones } from '../../indicaciones/composables/useIndicaciones'
import PanelCateteres from '../../urgencia/components/PanelCateteres.vue'
import PanelAntecedentes from './PanelAntecedentes.vue'
import { useFichaAdmision } from '../composables/useFichaAdmision'

const { admision, enc } = useFichaAdmision()
const { abrir: abrirIndicaciones } = useIndicaciones()

type SubTab = 'evo' | 'meds' | 'ordenes' | 'invasivos' | 'antecedentes'
const subTab = ref<SubTab>('evo')

const SUB_TABS: Array<{ id: SubTab; label: string }> = [
  { id: 'evo', label: 'Evolución' },
  { id: 'meds', label: 'Medicamentos e infusiones' },
  { id: 'ordenes', label: 'Órdenes' },
  { id: 'invasivos', label: 'Invasivos' },
  { id: 'antecedentes', label: 'Antecedentes' },
]
</script>

<template>
  <div v-if="admision && enc" class="er-pane">
    <div class="sub-tabs">
      <button v-for="t in SUB_TABS" :key="t.id" class="sub-tab" :class="{ active: subTab === t.id }" @click="subTab = t.id">{{ t.label }}</button>
    </div>

    <div v-if="subTab === 'evo'" class="panel">
      <div class="panel-h">Evolución médica</div>
      <div class="panel-c">
        <div class="u-fs-125 u-mb-10 u-suave"><b class="u-tinta">Diagnóstico de ingreso:</b> {{ admision.diagnosis || '—' }}</div>
        <PanelNotas :enc="enc" kind="evolucion" :prof-id="admision.professional_id" placeholder="Escriba la evolución del día…" button-label="Guardar evolución" :rows="4" />
      </div>
    </div>

    <div v-else-if="subTab === 'meds'" class="panel">
      <div class="panel-h">Medicamentos e infusiones <button class="ph-btn" @click="enc && abrirIndicaciones(enc, 'meds')">+ Indicar</button></div>
      <div class="panel-c"><PanelMedicamentos :enc="enc" /></div>
    </div>

    <div v-else-if="subTab === 'ordenes'" class="panel">
      <div class="panel-h">Órdenes de exámenes <button class="ph-btn" @click="enc && abrirIndicaciones(enc, 'exams')">+ Agregar / pedir paquete</button></div>
      <div class="panel-c"><PanelOrdenesExamen :enc="enc" /></div>
    </div>

    <div v-else-if="subTab === 'invasivos'" class="panel">
      <div class="panel-h">Procedimientos invasivos / catéteres</div>
      <div class="panel-c"><PanelCateteres :enc="enc" /></div>
    </div>

    <PanelAntecedentes v-else-if="subTab === 'antecedentes'" :patient-id="enc.patientId" />
  </div>
</template>
