<script setup lang="ts">
/** "Cargar resultados desde Excel" — ver `../helpers.ts` y `../composables/useCargaMasiva.ts`. */
import { computed } from 'vue'
import { fmtDate } from '@redmedica/date-utils'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { EXAM_CATS } from '../../urgencia/constants'
import { MAX_FILAS_CARGA } from '../helpers'
import { useCargaMasiva } from '../composables/useCargaMasiva'

const { abierto, texto, revision, revisando, guardando, progreso, cerrar, revisar, guardar } = useCargaMasiva()
const { toast } = useNotify()

const total = computed(() => revision.value?.filas.length ?? 0)

async function onRevisar(): Promise<void> {
  const r = await revisar()
  if (!r.ok) toast(r.error || 'No se pudo revisar', 'err')
}

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (r.guardados) toast(`${r.guardados} resultado(s) cargados. Los pacientes reciben el aviso.`, 'ok')
  if (r.fallidos.length) toast(`${r.fallidos.length} resultado(s) no se pudieron guardar`, 'err')
}
</script>

<template>
  <Modal :open="abierto" title="Cargar resultados desde Excel" size="xl" :close-on-backdrop="!guardando" @update:open="cerrar">
    <div class="note note-info u-mb-12">
      En Excel, poné un resultado por fila con estas columnas <b>en este orden</b>:<br />
      <b>Cédula · Examen · Categoría · Fecha · Informe · Link · Analito · Valor · Unidad</b><br />
      Para cargar valores usá una fila por analito, repitiendo cédula, examen y fecha: se juntan en un solo resultado y el rango lo pone el sistema según sexo y edad.<br />
      Seleccioná el rango (sin los títulos), copiá con Ctrl+C, y pegá acá abajo. Solo la cédula y el examen son obligatorios: sin categoría queda
      "Laboratorio", sin fecha queda la de hoy. Máximo {{ MAX_FILAS_CARGA }} filas por carga.
    </div>
    <div class="field">
      <label>Pegá acá</label>
      <textarea
        v-model="texto"
        rows="9"
        :disabled="guardando"
        placeholder="30001117&#9;Hemograma completo&#9;Laboratorio&#9;30/09/2026&#9;Hb 13,2 g/dL…&#9;https://…"
        class="carga-pegar"
      ></textarea>
    </div>

    <div v-if="revision">
      <div v-if="revision.errores.length" class="note note-err u-mt-12">
        <b>{{ revision.errores.length }} fila(s) con problema — no se van a guardar:</b><br />
        <template v-for="(e, i) in revision.errores.slice(0, 10)" :key="i">{{ e }}<br /></template>
        <template v-if="revision.errores.length > 10">…</template>
      </div>
      <template v-if="total">
        <div class="note note-info carga-listos">
          <b>{{ total }} resultado(s) listos para guardar.</b> Cada paciente recibe el aviso de resultado disponible.
        </div>
        <div class="carga-tabla">
          <table class="audit-table">
            <thead>
              <tr>
                <th>Fila</th>
                <th>Paciente</th>
                <th>Examen</th>
                <th>Categoría</th>
                <th>Fecha</th>
                <th>Informe</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in revision.filas" :key="f.fila">
                <td>{{ f.fila }}</td>
                <td>{{ f.paciente.name }}<br /><span class="u-tenue u-fs-12">{{ f.documento }}</span></td>
                <td>{{ f.name }}</td>
                <td>{{ EXAM_CATS[f.category] }}</td>
                <td>{{ fmtDate(f.performedAt) }}</td>
                <td>{{ f.report ? (f.report.length > 40 ? f.report.slice(0, 40) + '…' : f.report) : '—' }}<template v-if="f.fileUrl"> · link</template></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <div v-else-if="!guardando" class="note note-err u-mt-12">No hay ninguna fila lista para guardar.</div>
    </div>

    <template #footer>
      <button class="btn" :disabled="revisando || guardando" @click="onRevisar">{{ revisando ? 'Revisando…' : 'Revisar antes de guardar' }}</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" :disabled="guardando" @click="cerrar">Cancelar</button>
      <button v-if="total" class="btn btn-primary" :disabled="guardando" @click="onGuardar">{{ guardando ? `Guardando ${progreso}/${total}…` : `Guardar ${total}` }}</button>
    </template>
  </Modal>
</template>

<style scoped>
/* .field textarea (0,1,1) fija font-size: la clase scoped (0,2,0) le gana */
.carga-pegar{font-family:monospace;font-size:12.5px}
.carga-listos{margin-top:12px;background:#e3f5ea;border-color:#a8d9bd;color:#0b6b3a}
.carga-tabla{max-height:240px;overflow:auto;margin-top:8px}
</style>
