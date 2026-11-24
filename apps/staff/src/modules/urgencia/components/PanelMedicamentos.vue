<script setup lang="ts">
/** "Medicamentos indicados" dentro del panel Tratamiento — igual a `loadMeds()`/`addMed()` de index.html:7231-7261. */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useMedicamentos } from '../composables/useMedicamentos'
import { MED_ST } from '../constants'

const props = defineProps<{ enc: Encuentro }>()
const { medicamentos, cargando, form, cargar, agregar } = useMedicamentos()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onAgregar(): Promise<void> {
  const r = await agregar(props.enc)
  if (!r.ok) {
    toast(r.error || 'No se pudo indicar', 'err')
    return
  }
  toast('Indicación cargada', 'ok')
  if (r.avisoCarga) toast(r.avisoCarga, 'err')
}
</script>

<template>
  <div class="pme-bloque">
    <div class="section-label pme-titulo">Medicamentos indicados</div>
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <template v-else>
      <div v-if="!medicamentos.length" class="doc-empty">Sin indicaciones cargadas.</div>
      <div v-for="m in medicamentos" :key="m.id" class="med-row">
        <div class="mr-main">
          <div class="mr-title">{{ m.medication }}{{ m.dose ? ' · ' + m.dose : '' }}{{ m.route ? ' · ' + m.route : '' }}</div>
          <div class="mr-sub">
            {{ m.frequency ? m.frequency + ' · ' : '' }}<span class="badge-st" :class="'badge-' + m.status">{{ MED_ST[m.status] }}</span> · {{ fmtDateTime(m.ordered_at) }}
          </div>
        </div>
      </div>
    </template>

    <div class="pme-form">
      <input v-model="form.medication" placeholder="Medicamento" class="pme-medicamento" />
      <input v-model="form.dose" placeholder="Dosis" class="pme-campo" />
      <input v-model="form.route" placeholder="Vía" class="pme-via" />
      <input v-model="form.frequency" placeholder="Frecuencia" class="pme-campo" />
      <button class="btn" @click="onAgregar">Indicar</button>
    </div>
  </div>
</template>

<style scoped>
.pme-bloque{margin-top:10px;border-top:1px solid var(--border);padding-top:10px}
.pme-titulo{margin-top:0}
.pme-form{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.pme-medicamento{flex:1.4;min-width:120px}
.pme-campo{flex:1;min-width:90px}
.pme-via{flex:1;min-width:80px}
</style>
