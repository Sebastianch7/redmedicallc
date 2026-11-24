<script setup lang="ts">
/**
 * "Epicrisis" — igual al `pane-epicrisis` de `openAdmFicha()` (index.html:8363-8431),
 * con sus 2 sub-pestañas (médica/enfermería) y "Dar de alta"/"Reabrir"
 * (`dischargeAdm()`/`reopenAdm()`, T4.hosp.5). "Diagnósticos de egreso" usa el
 * buscador CIE-10 compartido (`BotonCie10.vue`). "Recetas de alta" reusa `PanelRecetas.vue`/
 * `ModalRecetaEditor.vue`/`ModalAlertaReceta.vue` de `modules/urgencia` tal
 * cual (ya genéricos por `Encuentro`) — con su estilo de lista (`med-row`)
 * en vez del `ord-block` propio del original, misma simplificación de reuso
 * que T4.hosp.2.
 */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useFichaAdmision } from '../composables/useFichaAdmision'
import { useEpicrisis } from '../composables/useEpicrisis'
import { DESTINO_ALTA } from '../constants'
import BotonCie10 from '../../../components/BotonCie10.vue'
import PanelRecetas from '../../urgencia/components/PanelRecetas.vue'

const { admision, enc, cerrar } = useFichaAdmision()
const { professionals } = useProfesionales()
const { form, subTab, inicializado, inicializar, guardar, darDeAlta, reactivar, imprimir } = useEpicrisis()
const { toast } = useNotify()

onMounted(() => admision.value && inicializar(admision.value))
watch(
  () => admision.value?.id,
  () => admision.value && inicializar(admision.value)
)

async function onGuardar(): Promise<void> {
  if (!admision.value) return
  const ok = await guardar(admision.value.id)
  toast(ok ? 'Epicrisis guardada' : 'No se pudo guardar', ok ? 'ok' : 'err')
}

async function onImprimir(): Promise<void> {
  if (!admision.value) return
  const ok = await guardar(admision.value.id)
  if (!ok) {
    toast('No se pudo guardar', 'err')
    return
  }
  const impreso = await imprimir(admision.value.id)
  if (!impreso) toast('No se pudo cargar la epicrisis', 'err')
}

async function onDarDeAlta(): Promise<void> {
  if (!admision.value) return
  const ok = await darDeAlta(admision.value.id)
  if (ok) {
    toast('Paciente dado de alta', 'ok')
    await cerrar()
  }
}

async function onReabrir(): Promise<void> {
  if (!admision.value) return
  const ok = await reactivar(admision.value.id)
  toast(ok ? 'Hospitalización reabierta' : 'No se pudo reabrir', ok ? 'ok' : 'err')
}
</script>

<template>
  <div v-if="inicializado && admision && enc" class="er-pane">
    <div class="sub-tabs">
      <button class="sub-tab" :class="{ active: subTab === 'medica' }" @click="subTab = 'medica'">Epicrisis médica</button>
      <button class="sub-tab" :class="{ active: subTab === 'enfermeria' }" @click="subTab = 'enfermeria'">Epicrisis enfermería</button>
    </div>

    <div v-if="subTab === 'medica'" class="ff-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Información de hospitalización</div>
          <div class="panel-c">
            <div class="row-2">
              <div class="field"><label>Fecha de ingreso</label><input :value="fmtDate(admision.admitted_at)" disabled /></div>
              <div class="field"><label>Fecha de alta</label><input v-model="form.fechaAlta" type="date" /></div>
            </div>
            <div class="field">
              <label>Médico tratante</label>
              <select v-model="form.medicoId">
                <option value="">— Sin asignar —</option>
                <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div class="ant-line u-mt-6"><b>Diagnóstico de ingreso:</b> {{ admision.diagnosis || '—' }}</div>
            <div class="field u-mt-10"><label>Diagnóstico de egreso (texto libre)</label><input v-model="form.dxEgreso" /></div>
            <div class="field u-mt-10"><label class="u-fila u-entre">Diagnósticos de egreso (CIE-10) <BotonCie10 v-model="form.dxCie" /></label><textarea v-model="form.dxCie" rows="3" placeholder="Diagnósticos codificados de egreso"></textarea></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-h">Recetas de alta</div>
          <div class="panel-c"><PanelRecetas :enc="enc" /></div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Evolución</div>
          <div class="panel-c">
            <div class="field"><label>Resumen</label><textarea v-model="form.resumen" rows="5"></textarea></div>
            <div class="field"><label>Tratamientos realizados</label><textarea v-model="form.tratamientos" rows="4"></textarea></div>
            <div class="row-2">
              <div class="field">
                <label>Operación</label>
                <select v-model="form.operacion">
                  <option value="">—</option>
                  <option value="no">No</option>
                  <option value="si">Sí</option>
                </select>
              </div>
              <div class="field">
                <label>Infección intrahosp.</label>
                <select v-model="form.infeccion">
                  <option value="">—</option>
                  <option value="no">No</option>
                  <option value="si">Sí</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Indicaciones de alta</div>
          <div class="panel-c">
            <div class="field"><label>Indicaciones</label><textarea v-model="form.indicaciones" rows="5"></textarea></div>
            <div class="field"><label>Pendientes</label><textarea v-model="form.pendientes" rows="3"></textarea></div>
            <div class="field">
              <label>Destino de alta</label>
              <div class="dest-radios-sm">
                <label v-for="d in DESTINO_ALTA" :key="d" class="dest-opt-sm"><input v-model="form.destino" type="radio" name="ep-dest" :value="d" /> {{ d }}</label>
              </div>
            </div>
            <div class="field"><label>Control</label><textarea v-model="form.control" rows="3"></textarea></div>
            <div class="p-add">
              <button class="btn btn-ghost" @click="onGuardar">Guardar epicrisis</button>
              <button class="btn btn-primary" @click="onImprimir">Imprimir epicrisis</button>
              <button v-if="admision.status !== 'alta'" class="btn epi-alta" @click="onDarDeAlta">Dar de alta</button>
              <button v-else class="btn" @click="onReabrir">Reabrir</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="ff-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Resumen de enfermería</div>
          <div class="panel-c">
            <div class="field"><label>Resumen de la evolución de enfermería</label><textarea v-model="form.enfResumen" rows="7"></textarea></div>
            <div class="field"><label>Estado del paciente al alta</label><textarea v-model="form.enfEstado" rows="4"></textarea></div>
          </div>
        </div>
      </div>
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Cuidados y procedimientos</div>
          <div class="panel-c">
            <div class="field"><label>Cuidados y procedimientos realizados</label><textarea v-model="form.enfCuidados" rows="7"></textarea></div>
            <div class="field"><label>Dispositivos / catéteres al alta</label><textarea v-model="form.enfDispositivos" rows="3"></textarea></div>
          </div>
        </div>
      </div>
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Educación e indicaciones al alta</div>
          <div class="panel-c">
            <div class="field"><label>Educación al paciente / familia</label><textarea v-model="form.enfEducacion" rows="6"></textarea></div>
            <div class="field"><label>Indicaciones de enfermería al alta</label><textarea v-model="form.enfIndicaciones" rows="4"></textarea></div>
            <div class="p-add"><button class="btn btn-ghost" @click="onGuardar">Guardar epicrisis</button></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* .btn.: .btn:hover (0,2,0) pisaba el borde */
.btn.epi-alta{border-color:var(--primary);color:var(--primary);font-weight:600}
</style>
