<script setup lang="ts">
/**
 * Detalle de conversación (chat + antecedentes) — igual a `#control-detail`/
 * `renderCtrlChat()`/`loadCtrlAntecedentes()` de index.html:1587-1603 y
 * :6024-6127 (T4.control.1/T4.control.3). El "banner" dice bajo qué regla
 * se puede escribir: control de exámenes abierto (se puede cerrar acá
 * mismo), consulta de la red (siempre abierta), o control cerrado
 * (solo lectura).
 */
import { computed, nextTick, ref, watch } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { ageFromBirthdate, fmtDate } from '@redmedica/date-utils'
import { ctrlDateTime } from '../helpers'
import { useControl } from '../composables/useControl'

const { pacienteActivo, antecedentes, cargandoAntecedentes, mensajesDe, bandaDe, puedeResponder, cerrarControl, responder, cerrarConversacion } = useControl()

const texto = ref('')

const pid = computed(() => pacienteActivo.value || '')
const mensajes = computed(() => mensajesDe(pid.value))
const banda = computed(() => bandaDe(pid.value))
const puede = computed(() => puedeResponder(pid.value))
const edad = computed(() => (antecedentes.value ? ageFromBirthdate(antecedentes.value.paciente.birthdate) : null))

/** La conversación abre y se queda en el último mensaje, también cuando llega uno nuevo en vivo. */
const cajaChat = ref<HTMLElement | null>(null)
let primeraVez = true
watch(pid, () => {
  primeraVez = true
})
watch(
  () => [pid.value, mensajes.value.length],
  async () => {
    await nextTick()
    if (cajaChat.value) cajaChat.value.scrollTo({ top: cajaChat.value.scrollHeight, behavior: primeraVez ? 'auto' : 'smooth' })
    primeraVez = false
  },
  { immediate: true }
)

async function onEnviar(): Promise<void> {
  const t = texto.value
  if (!t.trim()) return
  texto.value = ''
  await responder(t)
}

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter') onEnviar()
}
</script>

<template>
  <div>
    <button class="btn u-mb-12" @click="cerrarConversacion">‹ Volver a la lista</button>
    <div class="ctrl-split">
      <div class="ctrl-chat-col">
        <div class="ctrl-col-h"><Icon name="chat" :size="18" /> Conversación</div>
        <div ref="cajaChat" class="ctrl-chat-body">
          <div v-if="banda === 'abierta'" class="ctrl-banda abierta">
            <div>
              <b>Control de exámenes abierto</b>
              <span>El paciente eligió revisar sus resultados por chat. Cuando termines, cerralo.</span>
            </div>
            <button class="btn btn-primary pconv-cerrar" @click="cerrarControl(pid)">Cerrar control</button>
          </div>
          <div v-else-if="banda === 'consulta'" class="ctrl-banda">
            <div><b>Consulta de la red</b> <span>Este paciente no fue atendido antes por vos. Llega por su plan.</span></div>
          </div>
          <div v-else-if="banda === 'cerrado'" class="ctrl-banda">
            <div><b>Control cerrado</b> <span>Si le escribís, el paciente puede responderte durante 7 días.</span></div>
          </div>

          <div v-if="!mensajes.length" class="doc-empty pconv-vacio">Sin mensajes.</div>
          <TransitionGroup name="burbuja">
          <div v-for="(m, i) in mensajes" :key="i" class="cbub" :class="m.sender === 'paciente' ? 'pac' : 'med'">
            {{ m.body }}
            <div v-if="m.exam_results?.name" class="cb-examen"><Icon name="lab" :size="14" /> {{ m.exam_results.name }}</div>
            <div class="cb-meta">{{ ctrlDateTime(m.created_at) }}</div>
          </div>
          </TransitionGroup>
        </div>
        <div class="ctrl-chat-input">
          <input v-model="texto" :disabled="!puede" :placeholder="puede ? 'Escribí tu respuesta…' : 'Este control ya está cerrado.'" @keydown="onKeydown" />
          <button class="btn btn-primary" @click="onEnviar">Enviar</button>
        </div>
      </div>

      <div class="ctrl-antec-col">
        <div class="ctrl-col-h"><Icon name="historia" :size="18" /> Antecedentes del paciente</div>
        <div class="ctrl-antec-body">
          <div v-if="cargandoAntecedentes" class="doc-empty">Cargando…</div>
          <div v-else-if="!antecedentes" class="doc-empty">Paciente no encontrado.</div>
          <template v-else>
            <div class="antec-block">
              <div class="antec-row"><b>{{ antecedentes.paciente.name }}</b></div>
              <div class="antec-row">C.I.: {{ antecedentes.paciente.document || '—' }}<template v-if="edad != null"> · {{ edad }} años</template><template v-if="antecedentes.paciente.sex"> · {{ antecedentes.paciente.sex }}</template></div>
              <div v-if="antecedentes.paciente.phone" class="antec-row"><Icon name="telefono" :size="14" /> {{ antecedentes.paciente.phone }}</div>
              <div v-if="antecedentes.paciente.insurance" class="antec-row"><Icon name="clinica" :size="14" /> {{ antecedentes.paciente.insurance }}</div>
              <div v-if="antecedentes.paciente.allergies" class="antec-row u-peligro"><b>⚠️ Alergias:</b> {{ antecedentes.paciente.allergies }}</div>
              <div v-if="antecedentes.paciente.blood_type" class="antec-row"><b>Grupo sanguíneo:</b> {{ antecedentes.paciente.blood_type }}</div>
            </div>

            <div v-if="antecedentes.paciente.medical_history" class="antec-block">
              <h4>Antecedentes médicos</h4>
              <div class="antec-row">{{ antecedentes.paciente.medical_history }}</div>
            </div>

            <div v-if="antecedentes.antecedentes.length" class="antec-block">
              <h4>Antecedentes registrados</h4>
              <div v-for="(a, i) in antecedentes.antecedentes" :key="i" class="antec-row"><b>{{ a.title || a.kind || '' }}:</b> {{ a.observations || '' }}</div>
            </div>

            <div v-if="antecedentes.ultimaConsulta" class="antec-block">
              <h4>Última consulta</h4>
              <div class="antec-visit">
                <div class="av-top">{{ fmtDate(antecedentes.ultimaConsulta.consulted_at) }}<template v-if="antecedentes.ultimaConsulta.profesional"> — {{ antecedentes.ultimaConsulta.profesional }}</template></div>
                <div v-if="antecedentes.ultimaConsulta.diagnosis" class="antec-row"><b>Dx:</b> {{ antecedentes.ultimaConsulta.diagnosis }}</div>
                <div v-if="antecedentes.ultimaConsulta.reason" class="antec-row">{{ antecedentes.ultimaConsulta.reason }}</div>
              </div>
            </div>

            <div v-if="antecedentes.visitas.length" class="antec-block">
              <h4>Visitas recientes</h4>
              <div v-for="(v, i) in antecedentes.visitas" :key="i" class="antec-visit">
                <div class="av-top">{{ v.tipo }} · {{ fmtDate(v.fecha) }}</div>
                <div v-if="v.dx" class="antec-row">{{ v.dx }}</div>
                <div v-if="v.profesional" class="antec-row u-fs-12 u-tenue">{{ v.profesional }}</div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* (0,2,0) le gana a `.btn` (0,1,0) en padding; `.ctrl-banda button` no toca padding ni font-size. */
.pconv-cerrar{padding:6px 12px;font-size:12.5px}
.pconv-vacio{margin:auto}
</style>
