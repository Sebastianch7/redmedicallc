<script setup lang="ts">
/**
 * "Accesos al portal" — igual al bloque `admp-portal` de `loadPortalLinks()`
 * (index.html:9866-9885). "Dos firmas, no una": el acuerdo institucional
 * (arriba, se firma una sola vez) y el consentimiento del paciente con
 * *esta* institución (uno por persona — la firma de otra clínica no sirve
 * acá) son requisitos independientes.
 */
import { computed, onMounted } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { fmtDate, fmtDateTime } from '@redmedica/date-utils'
import { titleCase } from '../../../core/titleCase'
import { PLINK_ESTADO, CONS_ALCANCE } from '../constants'
import { usePortalAccesos } from '../composables/usePortalAccesos'
import ModalAcuerdoDatos from './ModalAcuerdoDatos.vue'
import ModalConsentimiento from './ModalConsentimiento.vue'
import type { PatientLinkRaw } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { links, acuerdo, firmas, cargando, puedeGestionar, cargar, decidir, abrirAcuerdo, abrirConsentimiento } = usePortalAccesos()

function nombreDe(link: PatientLinkRaw): string {
  return titleCase(link.patient_accounts?.full_name || link.patients?.name || 'el paciente')
}

function estadoDe(link: PatientLinkRaw) {
  return PLINK_ESTADO[link.status] || { t: link.status, c: '#555', bg: '#eee' }
}

function coincideDocumento(link: PatientLinkRaw): boolean {
  const a = (link.patient_accounts?.document || '').replace(/\D/g, '')
  const b = (link.patients?.document || '').replace(/\D/g, '')
  return a === b
}

const pendientesTexto = computed(() => {
  const n = links.value.filter((l) => l.status === 'pendiente').length
  return n ? `${n} solicitud${n === 1 ? '' : 'es'} esperando tu decisión.` : ''
})

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando solicitudes…</div>
  <template v-else>
    <div v-if="acuerdo.firmado" class="note note-info portal-ok">
      <b>✓ Acuerdo de tratamiento de datos vigente.</b>
      Versión {{ acuerdo.version || '—' }}, firmado el {{ acuerdo.fecha ? fmtDate(acuerdo.fecha) : '—' }} por {{ acuerdo.firmante || '—' }}<template v-if="acuerdo.cargo"> ({{ acuerdo.cargo }})</template>.
      <br v-if="acuerdo.documento" />
      <template v-if="acuerdo.documento">Documento: {{ acuerdo.documento }}</template>
      <br v-if="puedeGestionar" />
      <button v-if="puedeGestionar" class="btn btn-ghost u-mt-8" @click="abrirAcuerdo">Actualizar o revocar</button>
    </div>
    <div v-else class="note note-info portal-falta">
      <b>⛔ Falta el acuerdo firmado con RedMédica.</b>
      Hasta que la dirección registre el contrato de tratamiento de datos, esta institución <b>no puede autorizar a ningún paciente</b> ni aparecer en su historia unificada.
      <br />
      <button v-if="puedeGestionar" class="btn btn-primary u-mt-8" @click="abrirAcuerdo">Registrar el acuerdo firmado</button>
      <template v-else>Avisale a la dirección de la clínica.</template>
    </div>

    <NotaAyuda class="u-mb-14">
      <b>Dos firmas, no una.</b> Para que un paciente vea su información hacen falta las dos: el <b>acuerdo de la institución</b> con RedMédica (arriba, se firma una sola vez) y el
      <b>consentimiento del paciente con esta institución</b> (abajo, uno por persona).<br />
      La firma que el paciente dio en otra clínica <b>no sirve acá</b>: cada institución necesita la suya.<br />
      <b>Último año</b> le muestra los últimos 12 meses. <b>Historial completo</b> le abre todo, y solo se habilita si el documento que firmó cubre la historia clínica.<br />
      Verificá que el documento coincida (✓) antes de autorizar.
    </NotaAyuda>
    <div v-if="pendientesTexto" class="note note-info portal-pend"><b>{{ pendientesTexto }}</b></div>

    <div class="card">
      <div class="card-c u-p-0 u-scroll-x">
        <table class="audit-table portal-tabla">
          <thead>
            <tr>
              <th>Persona</th>
              <th>Documento</th>
              <th>Ficha</th>
              <th>Consentimiento</th>
              <th>Estado</th>
              <th>Solicitado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!links.length">
              <td colspan="7" class="portal-vacio">Todavía no hay pacientes registrados en el portal.</td>
            </tr>
            <tr v-for="link in links" :key="link.id">
              <td>
                <b>{{ nombreDe(link) }}</b>
                <div class="u-fs-12 u-suave">{{ link.patient_accounts?.email || '' }}</div>
              </td>
              <td>
                {{ link.patient_accounts?.document || '—' }}
                <span v-if="coincideDocumento(link)" class="portal-si" title="Coincide con la ficha">✓</span>
                <span v-else class="portal-no" title="No coincide con el documento de la ficha">⚠</span>
              </td>
              <td>{{ titleCase(link.patients?.name || '—') }}</td>
              <td>
                <template v-if="firmas[link.id]">
                  <span class="pill-status portal-pill-ok"><Icon name="firma" :size="14" /> Firmado</span>
                  <div class="portal-detalle">
                    {{ CONS_ALCANCE[firmas[link.id].alcance]?.t || firmas[link.id].alcance }}<br />
                    {{ firmas[link.id].version }} · {{ fmtDate(firmas[link.id].fecha_firma) }}
                  </div>
                </template>
                <span v-else class="pill-status portal-pill-no">Sin firmar</span>
              </td>
              <td>
                <span class="pill-status" :style="{ color: estadoDe(link).c, background: estadoDe(link).bg }">{{ estadoDe(link).t }}</span>
                <div v-if="link.history_access" class="portal-detalle">Historial completo</div>
              </td>
              <td class="u-nowrap">{{ fmtDateTime(link.requested_at) }}</td>
              <td>
                <div class="pl-acciones">
                  <span v-if="!puedeGestionar" class="u-tenue u-fs-12"><Icon name="candado" :size="14" /> Lo gestiona secretaría o administración.</span>
                  <template v-else-if="!firmas[link.id]">
                    <button class="btn btn-primary" @click="abrirConsentimiento(link.id, nombreDe(link))">Registrar consentimiento</button>
                    <div class="portal-aviso">Sin firma no se puede autorizar.</div>
                  </template>
                  <template v-else-if="link.status === 'activo'">
                    <button class="btn btn-ghost" @click="decidir(link.id, 'revocado', false)">Revocar acceso</button>
                    <template v-if="firmas[link.id].alcance === 'historia_y_examenes'">
                      <button v-if="link.history_access" class="btn btn-ghost" @click="decidir(link.id, 'activo', false)">Dejar solo último año</button>
                      <button v-else class="btn" @click="decidir(link.id, 'activo', true)">Dar historial completo</button>
                    </template>
                    <button class="btn btn-ghost" @click="abrirConsentimiento(link.id, nombreDe(link))">Actualizar consentimiento</button>
                  </template>
                  <template v-else>
                    <button class="btn btn-primary" @click="decidir(link.id, 'activo', false)">Autorizar (último año)</button>
                    <button v-if="firmas[link.id].alcance === 'historia_y_examenes'" class="btn" @click="decidir(link.id, 'activo', true)">Autorizar con historial completo</button>
                    <button class="btn btn-ghost" @click="decidir(link.id, 'revocado', false)">Rechazar</button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </template>

  <ModalAcuerdoDatos />
  <ModalConsentimiento />
</template>

<style scoped>
.portal-ok{margin-bottom:14px;background:#e3f5ea;border-color:#a8d9bd;color:#0b6b3a}
.portal-falta{margin-bottom:14px;background:#fde8e6;border-color:#f0b4ae;color:#a11}
.portal-pend{margin-bottom:14px;background:#fff4d6;border-color:#f0d089;color:#8a5300}
.portal-tabla{min-width:1080px}
/* .audit-table td fija padding con !important (style.css): igual que antes con el style en línea, el padding de la celda lo manda esa regla */
.portal-vacio{text-align:center;color:var(--ink-soft);padding:24px}
.portal-si{color:#0b6b3a}
.portal-no{color:#a11}
.portal-pill-ok{color:#0b6b3a;background:#e3f5ea}
.portal-pill-no{color:#a11;background:#fde8e6}
.portal-detalle{font-size:11px;color:var(--ink-soft);margin-top:3px}
.portal-aviso{font-size:11px;color:#a11;margin-top:4px}
</style>
