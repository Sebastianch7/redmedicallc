<script setup lang="ts">
/**
 * Los tres modales de documentos clínicos (certificado, récipe libre,
 * consentimiento) — igual a `openCertificado()`/`openRecipe()`/
 * `openConsentimiento()` de index.html:2027-2172. Montado una sola vez en
 * `App.vue`; se abren desde cualquier pantalla con `useDocumentos()`.
 */
import { computed } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { ageFromBirthdate } from '@redmedica/date-utils'
import { TIPOS_CERTIFICADO } from '../impresion'
import { useDocumentos } from '../composables/useDocumentos'

const { abierto, paciente, cert, recipe, consentimiento, imprimiendo, cerrar, imprimirCertificado, imprimirRecipe, imprimirConsentimiento } = useDocumentos()
const { toast } = useNotify()

const edad = computed(() => (paciente.value?.birthdate ? ageFromBirthdate(paciente.value.birthdate) : null))

async function onImprimirCertificado(): Promise<void> {
  const r = await imprimirCertificado()
  if (r.aviso) toast(r.aviso, 'err')
  if (r.folio) toast('✓ Certificado guardado · Folio ' + r.folio, 'ok')
}

function onImprimirRecipe(): void {
  const r = imprimirRecipe()
  if (!r.ok && r.error) toast(r.error, 'err')
}
</script>

<template>
  <Modal :open="abierto === 'certificado'" title="Certificado médico" @update:open="cerrar">
    <div v-if="paciente" class="note note-info u-mb-12">
      <b>{{ paciente.name || 'Paciente' }}</b> · C.I. {{ paciente.document || '—' }}<template v-if="edad != null"> · {{ edad }} años</template
      ><template v-if="paciente.address"> · {{ paciente.address }}</template>
    </div>
    <div class="field">
      <label for="cert-type">Tipo de certificado</label>
      <select id="cert-type" v-model="cert.tipo">
        <option v-for="t in TIPOS_CERTIFICADO" :key="t.id" :value="t.id">{{ t.label }}</option>
      </select>
    </div>
    <div class="row-2">
      <div class="field"><label for="cert-date">Fecha</label><input id="cert-date" v-model="cert.fecha" type="date" /></div>
      <div v-if="cert.tipo === 'reposo'" class="field"><label for="cert-days">Días de reposo</label><input id="cert-days" v-model="cert.dias" type="number" min="1" /></div>
    </div>
    <div class="field">
      <label for="cert-dx">Diagnóstico / motivo (viene de la consulta, podés editarlo)</label>
      <input id="cert-dx" v-model="cert.dx" placeholder="Ej: Faringoamigdalitis aguda" />
    </div>
    <div v-if="cert.tipo === 'libre'" class="field">
      <label for="cert-libre">Texto del certificado</label>
      <textarea id="cert-libre" v-model="cert.textoLibre" rows="4" placeholder="Escribí el texto completo…"></textarea>
    </div>
    <div class="field"><label for="cert-obs">Observaciones (opcional)</label><textarea id="cert-obs" v-model="cert.obs" rows="2"></textarea></div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cerrar</button>
      <button class="btn btn-primary" :disabled="imprimiendo" @click="onImprimirCertificado"><Icon name="imprimir" :size="16" /> Imprimir certificado</button>
    </template>
  </Modal>

  <Modal :open="abierto === 'recipe'" title="Récipe médico" @update:open="cerrar">
    <div class="u-fs-13 u-suave u-mb-8">Agregá los medicamentos con su dosis e indicación.</div>
    <div v-for="(it, i) in recipe.items" :key="i" class="row-2 u-mb-8">
      <div class="field u-m-0"><input v-model="it.name" placeholder="Medicamento" autocomplete="off" :aria-label="'Medicamento ' + (i + 1)" /></div>
      <div class="field u-m-0"><input v-model="it.dose" placeholder="Dosis (ej: 1 comp c/8h × 7 días)" autocomplete="off" :aria-label="'Dosis ' + (i + 1)" /></div>
    </div>
    <button class="btn btn-ghost docs-btn-chico" @click="recipe.items.push({ name: '', dose: '' })">+ Agregar medicamento</button>
    <div class="field u-mt-14">
      <label for="rx-obs">Indicaciones generales (opcional)</label>
      <textarea id="rx-obs" v-model="recipe.obs" rows="2" placeholder="Ej: Reposo, abundantes líquidos, control en 7 días…"></textarea>
    </div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cerrar</button>
      <button class="btn btn-primary" @click="onImprimirRecipe"><Icon name="imprimir" :size="16" /> Imprimir récipe</button>
    </template>
  </Modal>

  <Modal :open="abierto === 'consentimiento'" title="Consentimiento informado" @update:open="cerrar">
    <div class="field"><label for="cons-proc">Procedimiento / motivo</label><input id="cons-proc" v-model="consentimiento.procedimiento" placeholder="Ej: Endoscopia digestiva alta" /></div>
    <div class="field"><label for="cons-text">Texto del consentimiento</label><textarea id="cons-text" v-model="consentimiento.texto" rows="7"></textarea></div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cerrar</button>
      <button class="btn btn-primary" @click="imprimirConsentimiento"><Icon name="imprimir" :size="16" /> Imprimir</button>
    </template>
  </Modal>
</template>

<style scoped>
.docs-btn-chico{padding:5px 12px}
</style>
