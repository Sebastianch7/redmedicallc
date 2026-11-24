<script setup lang="ts">
/**
 * "Ingreso" — igual al `pane-ingreso` de `openAdmFicha()` (index.html:8275-8303),
 * con el examen físico de ingreso estructurado por segmentos corporales
 * (T4.hosp.3). "Diagnósticos de ingreso" usa el buscador CIE-10 compartido
 * (`BotonCie10.vue`, ex `cie10Btn()`).
 */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { useFichaAdmision } from '../composables/useFichaAdmision'
import { useIngresoAdmision } from '../composables/useIngresoAdmision'
import { SEGMENTOS_FISICOS } from '../constants'
import BotonCie10 from '../../../components/BotonCie10.vue'

const { admision } = useFichaAdmision()
const { form, inicializado, inicializar, guardar } = useIngresoAdmision()
const { toast } = useNotify()

onMounted(() => admision.value && inicializar(admision.value))
watch(
  () => admision.value?.id,
  () => admision.value && inicializar(admision.value)
)

async function onGuardar(): Promise<void> {
  if (!admision.value) return
  const ok = await guardar(admision.value.id)
  toast(ok ? 'Ingreso médico guardado' : 'No se pudo guardar el ingreso', ok ? 'ok' : 'err')
}
</script>

<template>
  <div v-if="inicializado" class="er-pane">
    <div class="ff-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Detalle de ingreso</div>
          <div class="panel-c">
            <div class="field"><label>Motivo de ingreso</label><textarea v-model="form.motivo" rows="3"></textarea></div>
            <div class="field"><label>Historial de la enfermedad</label><textarea v-model="form.historia" rows="7"></textarea></div>
            <div class="field"><label>Hipótesis diagnóstica</label><textarea v-model="form.hipotesis" rows="4"></textarea></div>
          </div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Antecedentes y diagnósticos</div>
          <div class="panel-c">
            <div class="field"><label>Procedencia</label><input v-model="form.procedencia" placeholder="Ej: Urgencia, traslado, domicilio" /></div>
            <div class="field"><label>Antecedentes (personales / familiares)</label><textarea v-model="form.antecedentes" rows="6"></textarea></div>
            <div class="field"><label class="u-fila u-entre">Diagnósticos de ingreso <BotonCie10 v-model="form.dx" /></label><textarea v-model="form.dx" rows="4"></textarea></div>
          </div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Examen físico</div>
          <div class="panel-c">
            <div class="ex-toggle">
              <label class="dest-opt"><input v-model="form.examtipo" type="radio" name="ing-examtipo" value="segmentario" /> Segmentario</label>
              <label class="dest-opt"><input v-model="form.examtipo" type="radio" name="ing-examtipo" value="general" /> General</label>
            </div>
            <div v-if="form.examtipo === 'segmentario'" class="seg-grid">
              <div v-for="[k, lbl] in SEGMENTOS_FISICOS" :key="k" class="field">
                <label>{{ lbl }}</label>
                <input v-model="form.seg[k]" />
              </div>
            </div>
            <div v-else class="field"><label>Examen físico general</label><textarea v-model="form.general" rows="12"></textarea></div>
            <div class="p-add"><button class="btn btn-primary" @click="onGuardar">Guardar ingreso</button></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
