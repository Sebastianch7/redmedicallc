<script setup lang="ts">
/**
 * "Menú enfermería" — igual a `menuEnf()` de index.html:8438-8447 y :8599-8646:
 * un menú lateral que muestra un panel a la vez (balance hídrico, control de
 * infusiones, ejecutar tratamiento, signos vitales, escalas, catéter,
 * evolución de enfermería, egreso). Todos menos "Balance hídrico" y "Egreso"
 * son el mismo dato/componente que ya existe en otro lado de la app —
 * reusados tal cual, sin duplicar nada (T4.hosp.2).
 */
import { ref } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useNotas } from '../../urgencia/composables/useNotas'
import PanelVitales from '../../urgencia/components/PanelVitales.vue'
import PanelEscalas from '../../urgencia/components/PanelEscalas.vue'
import PanelCateteres from '../../urgencia/components/PanelCateteres.vue'
import PanelMedicamentosEnfermeria from '../../urgencia/components/PanelMedicamentosEnfermeria.vue'
import PanelNotas from '../../urgencia/components/PanelNotas.vue'
import PanelBalanceHidrico from './PanelBalanceHidrico.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const props = defineProps<{ enc: Encuentro; profId: string | null }>()

type ItemMenuEnf = 'balance' | 'infusiones' | 'tratamiento' | 'vitales' | 'escalas' | 'cateter' | 'actividades' | 'egreso'

const ITEMS: Array<{ id: ItemMenuEnf; label: string; icono: string }> = [
  { id: 'balance', label: 'Balance hídrico', icono: 'gota' },
  { id: 'infusiones', label: 'Control de infusiones', icono: 'medicamento' },
  { id: 'tratamiento', label: 'Ejecutar tratamiento', icono: 'receta' },
  { id: 'vitales', label: 'Signos vitales', icono: 'signos' },
  { id: 'escalas', label: 'Escalas / Test', icono: 'grafico' },
  { id: 'cateter', label: 'Catéter / Sonda / Drenaje', icono: 'cateter' },
  { id: 'actividades', label: 'Evolución de enfermería', icono: 'editar' },
  { id: 'egreso', label: 'Egreso de enfermería', icono: 'puerta' },
]

/** Igual al default de `menuEnf()`: arranca en "balance" (index.html:8440, `active` de arranque). */
const activo = ref<ItemMenuEnf>('balance')

/** Igual a la rama `egreso` de `menuEnf()` (index.html:8639-8645) — solo escribe, no lista nada. */
const { texto: textoEgreso, agregar: agregarEgreso } = useNotas('enfermeria')
const { toast } = useNotify()

async function onRegistrarEgreso(): Promise<void> {
  if (!textoEgreso.value.trim()) {
    toast('Escribí algo', 'err')
    return
  }
  const ok = await agregarEgreso(props.enc, props.profId)
  toast(ok ? 'Registrado' : 'No se pudo guardar', ok ? 'ok' : 'err')
}
</script>

<template>
  <div class="menuenf-layout">
    <div class="menuenf-side">
      <button v-for="item in ITEMS" :key="item.id" class="menuenf-item" :class="{ active: activo === item.id }" @click="activo = item.id">
        <Icon :name="item.icono" :size="14" /> {{ item.label }}
      </button>
    </div>
    <div class="menuenf-content">
      <div v-if="activo === 'balance'" class="panel">
        <div class="panel-h">Balance hídrico del día</div>
        <div class="panel-c"><PanelBalanceHidrico :enc="enc" /></div>
      </div>

      <div v-else-if="activo === 'infusiones'" class="panel">
        <div class="panel-h">Control de infusiones (vías EV)</div>
        <div class="panel-c"><PanelCateteres :enc="enc" /></div>
      </div>

      <div v-else-if="activo === 'tratamiento'" class="panel">
        <div class="panel-h"><Icon name="receta" :size="14" /> Ejecutar tratamiento — medicamentos indicados por el médico</div>
        <div class="panel-c"><PanelMedicamentosEnfermeria :enc="enc" /></div>
        <NotaAyuda class="enf-nota">Al tocar <b>"Ejecutar ✓"</b> confirmás que administraste el medicamento. Recién ahí pasa a la cuenta médica (cobranza).</NotaAyuda>
      </div>

      <div v-else-if="activo === 'vitales'" class="panel">
        <div class="panel-h">Signos vitales</div>
        <div class="panel-c"><PanelVitales :enc="enc" read-only /></div>
      </div>

      <div v-else-if="activo === 'escalas'" class="panel">
        <div class="panel-h">Escalas / Test</div>
        <div class="panel-c"><PanelEscalas :enc="enc" /></div>
      </div>

      <div v-else-if="activo === 'cateter'" class="panel">
        <div class="panel-h">Catéter / Sonda Foley / Drenaje</div>
        <div class="panel-c"><PanelCateteres :enc="enc" /></div>
      </div>

      <div v-else-if="activo === 'actividades'" class="panel">
        <div class="panel-h">Actividades / Evolución de enfermería</div>
        <div class="panel-c"><PanelNotas :enc="enc" kind="enfermeria" :prof-id="profId" placeholder="Registro de actividad o evolución de enfermería…" button-label="Agregar" :rows="4" /></div>
      </div>

      <div v-else-if="activo === 'egreso'" class="panel">
        <div class="panel-h">Egreso de enfermería</div>
        <div class="panel-c">
          <NotaAyuda class="u-mb-12">Registro de condiciones del paciente al egreso de enfermería.</NotaAyuda>
          <textarea v-model="textoEgreso" rows="6" placeholder="Condiciones del paciente, pendientes, educación al alta…"></textarea>
          <div class="p-add"><button class="btn btn-primary" @click="onRegistrarEgreso">Registrar egreso</button></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.enf-nota{margin:0 12px 12px}
</style>
