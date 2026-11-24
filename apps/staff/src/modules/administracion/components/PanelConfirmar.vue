<script setup lang="ts">
/** "Confirmar" — igual a `loadConfirmar()` de index.html:10458-10487: citas sin confirmar del periodo, con el WhatsApp para pedir la confirmación. */
import { onMounted, ref, watch } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { useEstadoStaff } from '../../../core/estado'
import { waPhone } from '../../../core/whatsapp'
import { cargarCitasSinConfirmar, type CitaSinConfirmar } from '../api'
import { useAdministracion } from '../composables/useAdministracion'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { desde, hasta, versionRango } = useAdministracion()
const { org } = useEstadoStaff()
const citas = ref<CitaSinConfirmar[]>([])
const cargando = ref(true)
const error = ref(false)

/** Igual a `waMsgConfirm()` + `waLinkBtn()` de index.html:4532-4533. */
function linkWhatsapp(c: CitaSinConfirmar): string | null {
  const ph = waPhone(c.patients?.phone)
  if (!ph) return null
  const prof = c.professionals?.name
  const msg = `Hola ${c.patients?.name || ''}, le recordamos su cita en ${org.value?.name || 'la clínica'} el ${fmtDateTime(c.starts_at)}${prof ? ' con ' + prof : ''}. Por favor responda CONFIRMO para confirmar su asistencia. ¡Gracias!`
  return 'https://wa.me/' + ph + '?text=' + encodeURIComponent(msg)
}

async function cargar(): Promise<void> {
  cargando.value = true
  try {
    citas.value = await cargarCitasSinConfirmar({ desde: desde.value, hasta: hasta.value })
    error.value = false
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)
watch(versionRango, cargar)
</script>

<template>
  <div v-if="cargando && !citas.length" class="doc-empty">Cargando…</div>
  <div v-else-if="error" class="doc-empty">Error al cargar.</div>
  <template v-else>
    <NotaAyuda class="u-mb-14">Pacientes con cita <b>sin confirmar</b> en el período (estado "agendada"). Llamalos para confirmar y bajar el ausentismo.</NotaAyuda>
    <div class="kpi-grid u-mb-14">
      <div class="kpi"><div class="kpi-label">Citas sin confirmar</div><div class="kpi-value">{{ citas.length }}</div></div>
    </div>
    <div class="card">
      <div class="card-c u-p-0 u-scroll-x">
        <table class="audit-table">
          <thead>
            <tr>
              <th>Fecha y hora</th>
              <th>Paciente</th>
              <th>Cédula</th>
              <th>Teléfono</th>
              <th>Profesional</th>
              <th>Recordar</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in citas" :key="c.id">
              <td class="u-nowrap">{{ fmtDateTime(c.starts_at) }}</td>
              <td>
                <b>{{ c.patients?.name || '—' }}</b>
              </td>
              <td>{{ c.patients?.document || '—' }}</td>
              <td>{{ c.patients?.phone || '—' }}</td>
              <td>{{ c.professionals?.name || '—' }}</td>
              <td>
                <a v-if="linkWhatsapp(c)" class="btn btn-ghost conf-wa" :href="linkWhatsapp(c)!" target="_blank" rel="noopener"><Icon name="whatsapp" :size="16" /> WhatsApp</a>
                <span v-else class="u-tenue u-fs-12">Sin teléfono</span>
              </td>
            </tr>
            <tr v-if="!citas.length">
              <td colspan="6" class="conf-vacio">No hay citas sin confirmar en el período.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </template>
</template>

<style scoped>
/* .btn: le gana a .btn-ghost:hover y .btn:hover, que pisan color y borde (antes lo hacía el style en línea) */
.btn.conf-wa{padding:4px 11px;color:#1c7a4a;border-color:#8fd0a8}
/* padding sin !important a propósito: `.audit-table td` lo fija con !important y ya le ganaba al style en línea */
.conf-vacio{text-align:center;color:var(--ink-soft);padding:24px}
</style>
