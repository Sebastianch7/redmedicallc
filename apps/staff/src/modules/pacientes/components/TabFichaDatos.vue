<script setup lang="ts">
/**
 * "Ficha" — igual a `renderFicha()`/`saveFicha()` de index.html:4677-4816.
 * "Certificado médico"/"Récipe"/"Consentimiento" (de un procedimiento, no
 * el de datos) abren los documentos de `modules/documentos` (T5.3-T5.5).
 */
import { computed, onMounted, watch } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { useFichaPaciente } from '../composables/useFichaPaciente'
import { useConsentimientoDatosPaciente } from '../composables/useConsentimientoDatosPaciente'
import { CONS_ALCANCE } from '../../administracion/constants'
import { waOpen } from '../../../core/whatsapp'
import { useDocumentos } from '../../documentos/composables/useDocumentos'
import CampoTelefono from '../../../components/CampoTelefono.vue'
import CampoDocumento from '../../../components/CampoDocumento.vue'

const { paciente, pacienteId, form, guardando, puedeEliminar, guardar, eliminar } = useFichaPaciente()
const { estado: consentimiento, cargando: cargandoConsentimiento, cargar: cargarConsentimiento, abrirModal: abrirConsentimiento } = useConsentimientoDatosPaciente()
const { toast } = useNotify()

const hayAlertas = computed(() => !!(form.allergies.trim() || form.medicalHistory.trim()))

const { abrirCertificado, abrirRecipe, abrirConsentimiento: abrirConsentimientoInformado } = useDocumentos()

async function onGuardar(): Promise<void> {
  const r = await guardar()
  toast(r.ok ? 'Ficha guardada' : r.error || 'Error al guardar', r.ok ? 'ok' : 'err')
}

/** Igual a `waOpenField('f-phone')` de index.html:4424. */
function onWhatsapp(): void {
  if (!form.phone.trim()) {
    toast('Este paciente no tiene teléfono cargado', 'err')
    return
  }
  waOpen(form.phone)
}

onMounted(() => pacienteId.value && cargarConsentimiento(pacienteId.value))
watch(pacienteId, (id) => id && cargarConsentimiento(id))
</script>

<template>
  <div v-if="paciente">
    <div v-if="hayAlertas" class="pt-alerts">
      <div v-if="form.allergies.trim()" class="pt-alert pt-alert-danger"><span>⚠</span><div><b>ALERGIAS:</b> {{ form.allergies }}</div></div>
      <div v-if="form.medicalHistory.trim()" class="pt-alert pt-alert-warn"><span>ℹ</span><div><b>Antecedentes:</b> {{ form.medicalHistory }}</div></div>
    </div>

    <div v-if="cargandoConsentimiento" class="doc-empty">Cargando consentimiento…</div>
    <template v-else-if="consentimiento">
      <div v-if="consentimiento.firmado" class="note note-info fd-cons-ok">
        <b>✓ Consentimiento de datos firmado.</b> {{ CONS_ALCANCE[consentimiento.alcance || '']?.t || consentimiento.alcance }} · {{ consentimiento.version }} · {{ consentimiento.fecha }}
        <template v-if="consentimiento.parentesco"> · firmó {{ consentimiento.firmante }} ({{ consentimiento.parentesco }})</template>
        <br v-if="consentimiento.documento" />
        <span v-if="consentimiento.documento" class="u-fs-12">Documento: {{ consentimiento.documento }}</span>
        <button class="btn btn-ghost fd-btn-cons" @click="abrirConsentimiento(pacienteId!, paciente.name)">Actualizar</button>
      </div>
      <div v-else-if="consentimiento.acuerdo_institucion === false" class="note note-info fd-cons-sin-acuerdo">
        <b>⛔ La institución no tiene acuerdo de tratamiento de datos.</b> Hasta registrarlo no se pueden tomar consentimientos. Está en Administración → Accesos al portal.
      </div>
      <div v-else class="note note-info fd-cons-pendiente">
        <b>Sin consentimiento de datos.</b> Este paciente todavía no firmó el permiso para tratar y compartir su información.
        <button class="btn fd-btn-cons" @click="abrirConsentimiento(pacienteId!, paciente.name)">Registrar</button>
      </div>
    </template>

    <div class="row-2">
      <div class="field"><label>Nombre y apellido</label><input v-model="form.name" /></div>
      <div class="field"><label>Documento</label><CampoDocumento v-model:numero="form.document" v-model:tipo="form.documentType" /></div>
    </div>
    <div class="row-3">
      <div class="field"><label>Fecha de nacimiento</label><input v-model="form.birthdate" type="date" /></div>
      <div class="field">
        <label>Sexo</label>
        <select v-model="form.sex">
          <option value="">—</option>
          <option value="F">Femenino</option>
          <option value="M">Masculino</option>
          <option value="Otro">Otro</option>
        </select>
      </div>
      <div class="field"><label>Grupo sanguíneo</label><input v-model="form.bloodType" placeholder="Ej: O+" /></div>
    </div>
    <div class="row-2">
      <div class="field">
        <label>Teléfono</label>
        <div class="u-flex u-gap-6">
          <CampoTelefono v-model="form.phone" />
          <button
            type="button"
            class="btn btn-ghost fd-btn-wa"
            title="Escribir al WhatsApp del paciente"
            @click="onWhatsapp"
          >
            <Icon name="whatsapp" />
          </button>
        </div>
      </div>
      <div class="field"><label>Correo</label><input v-model="form.email" /></div>
    </div>
    <div class="field"><label>Dirección</label><input v-model="form.address" /></div>
    <div class="field"><label>Alergias</label><textarea v-model="form.allergies" rows="2" placeholder="Medicamentos, alimentos…"></textarea></div>
    <div class="field"><label>Antecedentes (personales / familiares)</label><textarea v-model="form.medicalHistory" rows="3"></textarea></div>
    <div class="field"><label>Observaciones</label><textarea v-model="form.notes" rows="2"></textarea></div>

    <div class="foot-inline">
      <button v-if="puedeEliminar" class="btn btn-danger" @click="eliminar">Eliminar paciente</button>
      <button class="btn btn-ghost" @click="pacienteId && abrirCertificado(pacienteId)">Certificado médico</button>
      <button class="btn btn-ghost" @click="pacienteId && abrirRecipe(pacienteId)">Récipe</button>
      <button class="btn btn-ghost" @click="pacienteId && abrirConsentimientoInformado(pacienteId)">Consentimiento</button>
      <div class="spacer"></div>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar ficha</button>
    </div>
  </div>
</template>

<style scoped>
.fd-cons-ok{background:#e3f5ea;border-color:#a8d9bd;color:#0b6b3a;margin-bottom:14px}
.fd-cons-sin-acuerdo{background:#fde8e6;border-color:#f0b4ae;color:#a11;margin-bottom:14px}
.fd-cons-pendiente{background:#fff4d6;border-color:#f0d089;color:#8a5300;margin-bottom:14px}
.fd-btn-cons{margin-left:10px;padding:3px 10px}
/* .btn.: .btn:hover / .btn-ghost:hover (0,2,0) pisaban color y borde */
.btn.fd-btn-wa{padding:0 13px;color:#1c7a4a;border-color:#8fd0a8}
</style>
