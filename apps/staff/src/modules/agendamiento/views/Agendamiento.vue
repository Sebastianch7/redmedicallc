<script setup lang="ts">
/**
 * "Agendamiento — Recepción" — igual a `#view-agendamiento`/`initAgendamiento()`
 * de index.html:1499-1570 y :6130-6142: la pantalla donde vive la
 * secretaria. Arriba, el día de hoy con acciones rápidas
 * (`cargarRecepHoy()`/`recepEstado()`); abajo, buscar un paciente ya
 * cargado o registrar uno nuevo, con el mismo formulario de 3 ramas
 * (consulta/urgencia/hospitalización) para los dos casos.
 *
 * `ModalIngresoExistente` se mudó a `App.vue` (montaje global) en
 * T4.control.3: "Agendar hora con el médico" desde una solicitud de
 * Control médico abre ese mismo modal, y solo existe en el DOM si está
 * montado — igual que `ModalPagos`/`ModalCuentasCobro` (T4.adm.4/T4.adm.5).
 */
import { computed, onMounted, onUnmounted } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDate, hm } from '@redmedica/date-utils'
import { titleCase } from '../../../core/titleCase'
import { waOpen, waPhone } from '../../../core/whatsapp'
import { tienePermiso } from '../../../core/roleAccess'
import { STATUS } from '../../agenda/constants'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useRecordarCita } from '../../agenda/composables/useRecordarCita'
import ModalRecordarCita from '../../agenda/components/ModalRecordarCita.vue'
import { useAgendamiento } from '../composables/useAgendamiento'
import { useFichaPaciente } from '../../pacientes/composables/useFichaPaciente'
import type { CitaRecepDia } from '../types'
import { tipoDocumentoPorDefecto } from '../../../core/pais'
import CampoTelefono from '../../../components/CampoTelefono.vue'
import CampoDocumento from '../../../components/CampoDocumento.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { professionals, cargarProfesionales } = useProfesionales()
const { cargarPacientes } = usePacientes()
const { abrir: abrirRecordarCita } = useRecordarCita()
const { toast } = useNotify()
const { abrir: abrirFichaPaciente } = useFichaPaciente()

const {
  recepHoy,
  cargandoRecep,
  cargarRecepHoy,
  recepEstado,
  formNuevo,
  errorNuevo,
  guardandoNuevo,
  registrarNuevo,
  q,
  resultados,
  buscando,
  buscarConDemora,
  abrirIngresoExistente,
} = useAgendamiento()

let recepTimer: ReturnType<typeof setInterval> | null = null

onMounted(async () => {
  // el formulario se arma al cargar el módulo, antes de conocer el país de la clínica
  if (!formNuevo.document) formNuevo.documentType = tipoDocumentoPorDefecto()
  await Promise.all([cargarProfesionales(), cargarPacientes(), cargarRecepHoy()])
  // Los tiempos de espera envejecen solos — igual a index.html:6138-6140.
  recepTimer = setInterval(() => cargarRecepHoy(), 60000)
})
onUnmounted(() => {
  if (recepTimer) clearInterval(recepTimer)
})

const puedeAccionar = computed(() => tienePermiso('agenda_gestionar'))

const cuenta = (k: string) => recepHoy.value.filter((c) => c.status === k).length
const pendientes = computed(() => recepHoy.value.filter((c) => ['agendada', 'confirmada'].includes(c.status)).length)
const enSala = computed(() => cuenta('en_sala'))
const atendiendo = computed(() => cuenta('en_atencion'))
const listos = computed(() => cuenta('atendida'))
const faltaron = computed(() => cuenta('no_asistio'))

function espera(c: CitaRecepDia): number | null {
  if (!c.arrived_at || c.attended_at) return null
  return Math.round((Date.now() - new Date(c.arrived_at).getTime()) / 60000)
}
function colorEspera(min: number | null): string {
  if (min === null) return ''
  return min >= 45 ? '#b0413e' : min >= 20 ? '#b26a00' : '#0b6b3a'
}

/** Igual a `openPatientDetail(patient_id, 'ficha')` de index.html:6151/:6222. */
function abrirFicha(patientId: string | null | undefined): void {
  if (patientId) void abrirFichaPaciente(patientId, 'ficha')
}

/** Igual al botón "Recordar"/WhatsApp de `fila()` (index.html:6196-6200). */
function recordarOWhatsapp(c: CitaRecepDia): void {
  if (!c.patients?.phone) return
  if (['agendada', 'confirmada'].includes(c.status)) {
    abrirRecordarCita({
      id: c.id,
      starts_at: c.starts_at,
      ends_at: c.ends_at,
      reason: c.reason,
      status: c.status,
      room: null,
      notes: null,
      professional_id: c.professional_id || '',
      patient_id: c.patient_id,
      is_telemedicine: c.is_telemedicine,
      arrived_at: c.arrived_at,
      attended_at: c.attended_at,
      cancel_reason: c.cancel_reason,
      sobrecupo: c.sobrecupo,
      sobrecupo_motivo: null,
      professionals: c.professionals ? { name: c.professionals.name, color: null } : null,
      patients: c.patients ? { name: c.patients.name } : null,
    })
  } else {
    waOpen(waPhone(c.patients.phone))
  }
}

function slotMinutesDe(profId: string): number {
  return professionals.value.find((p) => p.id === profId)?.slot_minutes || 15
}

async function onRegistrarNuevo(): Promise<void> {
  const profId = formNuevo.servicio === 'hospitalizacion' ? formNuevo.hospProfId : formNuevo.profId
  const r = await registrarNuevo(slotMinutesDe(profId))
  if (r.ok) {
    toast(r.mensaje, 'ok')
    await cargarRecepHoy()
  }
}
</script>

<template>
  <div id="view-agendamiento">
    <div class="toolbar"><div class="agd-titulo">Agendamiento — Recepción</div></div>
    <div class="agd-cuerpo">
      <div class="agd-arriba">
        <div class="agd-kpis">
          <div class="agd-kpi">
            <div class="agd-kpi-num agd-n-hoy">{{ recepHoy.length }}</div>
            <div class="agd-kpi-lbl">Citas hoy</div>
          </div>
          <div class="agd-kpi">
            <div class="agd-kpi-num agd-n-pend">{{ pendientes }}</div>
            <div class="agd-kpi-lbl">Por llegar</div>
          </div>
          <div class="agd-kpi">
            <div class="agd-kpi-num agd-n-sala">{{ enSala }}</div>
            <div class="agd-kpi-lbl">En sala</div>
          </div>
          <div class="agd-kpi">
            <div class="agd-kpi-num agd-n-atend">{{ atendiendo }}</div>
            <div class="agd-kpi-lbl">En atención</div>
          </div>
          <div class="agd-kpi">
            <div class="agd-kpi-num agd-n-listos">{{ listos }}</div>
            <div class="agd-kpi-lbl">Atendidos</div>
          </div>
          <div class="agd-kpi">
            <div class="agd-kpi-num agd-n-falta">{{ faltaron }}</div>
            <div class="agd-kpi-lbl">No vinieron</div>
          </div>
        </div>

        <div class="card">
          <div class="card-c u-p-0 u-scroll-x">
            <div class="agd-tabla-cab">
              <b class="u-display">Hoy · {{ fmtDate(new Date()) }}</b>
              <div class="spacer u-flex-1"></div>
              <button class="btn btn-ghost agd-bt-5x12" @click="cargarRecepHoy">Actualizar</button>
            </div>
            <table class="audit-table agd-tabla">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Paciente</th>
                  <th>Profesional</th>
                  <th>Estado</th>
                  <th>Esperando</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!cargandoRecep && !recepHoy.length">
                  <td colspan="6" class="agd-vacio">No hay citas para hoy. Podés agendar una más abajo.</td>
                </tr>
                <tr v-for="c in recepHoy" :key="c.id" :style="['anulada', 'no_asistio'].includes(c.status) ? { opacity: 0.55 } : undefined">
                  <td class="u-nowrap">
                    <b>{{ hm(c.starts_at) }}</b>
                    <span v-if="c.is_telemedicine"> 🎥</span>
                    <span v-if="c.sobrecupo" title="Sobrecupo"> ⊕</span>
                  </td>
                  <td>
                    <b>{{ titleCase(c.patients?.name || 'Sin paciente') }}</b>
                    <div class="u-fs-115 u-suave">{{ c.patients?.document || '' }}{{ c.reason ? ' · ' + c.reason : '' }}</div>
                  </td>
                  <td>{{ c.professionals?.name || '—' }}</td>
                  <td>
                    <span class="pill-status" :style="{ color: '#fff', background: STATUS[c.status]?.color || '#888' }">{{ STATUS[c.status]?.corto || c.status }}</span>
                    <div v-if="c.status === 'anulada' && c.cancel_reason" class="agd-motivo">{{ c.cancel_reason }}</div>
                  </td>
                  <td class="u-nowrap">
                    <b v-if="espera(c) !== null" :style="{ color: colorEspera(espera(c)) }">{{ espera(c) }} min</b>
                    <template v-else>—</template>
                  </td>
                  <td>
                    <div class="pl-acciones">
                      <template v-if="puedeAccionar">
                        <template v-if="['agendada', 'confirmada'].includes(c.status)">
                          <button class="btn btn-primary agd-bt-5x12" @click="recepEstado(c.id, 'en_sala')">Llegó</button>
                          <button v-if="c.status === 'agendada'" class="btn agd-bt-5x10" @click="recepEstado(c.id, 'confirmada')">Confirmó</button>
                          <button class="btn btn-ghost agd-bt-5x10" @click="recepEstado(c.id, 'no_asistio')">No vino</button>
                          <button class="btn btn-ghost agd-anular" @click="recepEstado(c.id, 'anulada')">Anular</button>
                        </template>
                        <template v-else-if="c.status === 'en_sala'">
                          <button v-if="tienePermiso('clinico_datos')" class="btn btn-primary agd-bt-5x12" @click="recepEstado(c.id, 'en_atencion')">Pasar a consulta</button>
                          <span v-else class="u-fs-115 u-tenue">Esperando al profesional</span>
                          <button class="btn btn-ghost agd-bt-5x10" @click="recepEstado(c.id, 'no_asistio')">Se fue</button>
                        </template>
                        <template v-else-if="c.status === 'en_atencion' && c.patient_id">
                          <button class="btn agd-bt-5x10" @click="abrirFicha(c.patient_id)">Ver ficha</button>
                        </template>
                      </template>
                      <button
                        v-if="c.patients?.phone"
                        class="btn agd-wa"
                        :title="['agendada', 'confirmada'].includes(c.status) ? 'Recordarle la cita' : 'Escribirle por WhatsApp'"
                        @click="recordarOWhatsapp(c)"
                      >
                        {{ ['agendada', 'confirmada'].includes(c.status) ? 'Recordar' : 'WhatsApp' }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="agd-abajo">
        <div class="ag-card">
          <div class="section-label agd-sin-mt">1 · Buscar paciente por cédula o nombre</div>
          <input v-model="q" class="search-input" placeholder="Escribí la cédula o el nombre…" autocomplete="off" @input="buscarConDemora" />
          <div class="u-mt-12">
            <div v-if="!q.trim()" class="doc-empty">Escribí una cédula o nombre para buscar al paciente y agendarlo.</div>
            <div v-else-if="buscando" class="doc-empty">Buscando…</div>
            <div v-else-if="!resultados.length" class="doc-empty">No se encontró ningún paciente con "{{ q }}". Si es nuevo, cargalo abajo.</div>
            <div v-for="p in resultados" :key="p.id" class="ag-row">
              <div class="ag-main">
                <div class="ag-name">{{ p.name }}</div>
                <div class="ag-sub">{{ p.document || 'Sin cédula' }}{{ p.phone ? ' · ' + p.phone : '' }}</div>
              </div>
              <button class="btn btn-ghost agd-bt-6x12" @click="abrirFicha(p.id)">Ficha</button>
              <button class="btn btn-primary agd-bt-6x14" @click="abrirIngresoExistente(p)">Agendar ›</button>
            </div>
          </div>
        </div>

        <div class="ag-card agd-mt-18">
          <div class="section-label agd-sin-mt">¿Paciente nuevo? Cargá sus datos</div>
          <div class="row-2">
            <div class="field"><label>Nombre y apellido *</label><input v-model="formNuevo.name" autocomplete="off" /></div>
            <div class="field"><label>Documento</label><CampoDocumento v-model:numero="formNuevo.document" v-model:tipo="formNuevo.documentType" /></div>
          </div>
          <div class="row-2">
            <div class="field"><label>Teléfono</label><CampoTelefono v-model="formNuevo.phone" /></div>
            <div class="field"><label>Correo</label><input v-model="formNuevo.email" autocomplete="off" /></div>
          </div>
          <div class="field"><label>Fecha de nacimiento</label><input v-model="formNuevo.birthdate" type="date" /></div>
          <div class="field"><label>Dirección</label><input v-model="formNuevo.address" autocomplete="off" /></div>

          <div class="section-label">2 · ¿A qué servicio ingresa el paciente?</div>
          <div class="field">
            <label>Servicio *</label>
            <select v-model="formNuevo.servicio">
              <option value="consulta">Consulta médica (agenda con médico)</option>
              <option value="urgencia">Urgencias</option>
              <option value="hospitalizacion">Hospitalización</option>
            </select>
          </div>

          <template v-if="formNuevo.servicio === 'consulta'">
            <div class="row-2">
              <div class="field">
                <label>Médico *</label>
                <select v-model="formNuevo.profId">
                  <option value="">— Elegí el médico —</option>
                  <option v-for="p in professionals" :key="p.id" :value="p.id">{{ titleCase(p.name) }}{{ p.specialty ? ' · ' + p.specialty : '' }}</option>
                </select>
              </div>
              <div class="field"><label>Motivo de consulta</label><input v-model="formNuevo.reason" placeholder="Ej: control, dolor abdominal…" /></div>
            </div>
            <div class="row-2">
              <div class="field"><label>Fecha *</label><input v-model="formNuevo.date" type="date" /></div>
              <div class="field"><label>Hora *</label><input v-model="formNuevo.time" type="time" /></div>
            </div>
          </template>

          <template v-else-if="formNuevo.servicio === 'urgencia'">
            <div class="field"><label>Motivo de consulta / molestia *</label><input v-model="formNuevo.erReason" placeholder="Ej: dolor torácico, caída, fiebre…" /></div>
            <NotaAyuda class="u-mt-8">El paciente entra directo a la <b>lista de Urgencias</b> para ser categorizado (triage) por el equipo.</NotaAyuda>
          </template>

          <template v-else>
            <div class="row-2">
              <div class="field">
                <label>Médico tratante *</label>
                <select v-model="formNuevo.hospProfId">
                  <option value="">— Elegí el médico —</option>
                  <option v-for="p in professionals" :key="p.id" :value="p.id">{{ titleCase(p.name) }}{{ p.specialty ? ' · ' + p.specialty : '' }}</option>
                </select>
              </div>
              <div class="field"><label>Previsión / seguro</label><input v-model="formNuevo.insurance" placeholder="FONASA, ISAPRE, seguro, particular…" /></div>
            </div>
            <div class="row-2">
              <div class="field"><label>Motivo de ingreso / diagnóstico</label><input v-model="formNuevo.hospReason" placeholder="Ej: neumonía, infarto…" /></div>
              <div class="field"><label>Pieza / Cama</label><input v-model="formNuevo.room" placeholder="Ej: 302 / A" /></div>
            </div>
            <div class="section-label">Familiar responsable</div>
            <div class="row-2">
              <div class="field"><label>Nombre del familiar *</label><input v-model="formNuevo.respName" autocomplete="off" /></div>
              <div class="field"><label>Cédula del familiar</label><input v-model="formNuevo.respDoc" autocomplete="off" /></div>
            </div>
            <div class="row-2">
              <div class="field"><label>Teléfono del familiar *</label><CampoTelefono v-model="formNuevo.respPhone" /></div>
              <div class="field"><label>Parentesco</label><input v-model="formNuevo.respRelation" placeholder="Hijo/a, esposo/a, madre…" /></div>
            </div>
          </template>

          <div class="p-add"><button class="btn btn-primary" :disabled="guardandoNuevo" @click="onRegistrarNuevo">Registrar y enviar al servicio</button></div>
          <div v-if="errorNuevo" class="note note-err u-mt-10">{{ errorNuevo }}</div>
        </div>
      </div>
    </div>

    <ModalRecordarCita />
  </div>
</template>

<style scoped>
.agd-titulo{font-family:var(--font-display);font-weight:600;font-size:15px}
.agd-cuerpo{flex:1;overflow:auto;padding:22px 18px}
.agd-arriba{max-width:1040px;margin:0 auto 18px}
.agd-abajo{max-width:760px;margin:0 auto}
.agd-kpis{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.agd-kpi{flex:1;min-width:104px;border:1px solid var(--border, #e0e2dc);border-radius:10px;padding:10px 12px;background:var(--surface, #fff)}
.agd-kpi-num{font-size:22px;font-weight:700;line-height:1}
.agd-n-hoy{color:var(--ink, #222)}
.agd-n-pend{color:#8d948e}
.agd-n-sala{color:#d63aa8}
.agd-n-atend{color:#7c3aed}
.agd-n-listos{color:#0f4d3d}
.agd-n-falta{color:#e5b53a}
.agd-kpi-lbl{font-size:11.5px;color:var(--ink-soft);margin-top:3px}
.agd-tabla-cab{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--border, #eee)}
.agd-tabla{min-width:900px}
/* .audit-table td fija padding con !important (style.css): igual que antes con el style en línea, el padding de la celda lo manda esa regla */
.agd-vacio{text-align:center;color:var(--ink-soft);padding:26px}
.agd-motivo{font-size:11px;color:var(--ink-soft);margin-top:2px}
/* .btn.x: le gana a .btn:hover/.btn-ghost:hover (0,2,0), como el style en línea */
.btn.agd-bt-5x12{padding:5px 12px}
.btn.agd-bt-5x10{padding:5px 10px}
.btn.agd-bt-6x12{padding:6px 12px}
.btn.agd-bt-6x14{padding:6px 14px}
.btn.agd-anular{padding:5px 10px;color:#a11}
.btn.agd-wa{padding:4px 9px;background:#25d366;color:#fff;border:none}
.agd-sin-mt{margin-top:0}
.agd-mt-18{margin-top:18px}
</style>
