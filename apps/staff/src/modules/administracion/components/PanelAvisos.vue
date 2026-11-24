<script setup lang="ts">
/**
 * "Avisos de WhatsApp" — funcionalidad nueva, no existe en el original (ver
 * `PLAN_WHATSAPP_META.md` §8). Muestra la cola de `notificaciones_salientes`:
 * pendientes (esperando al dispatcher), fallidos (con su error y un
 * fallback manual por `wa.me`) y ya enviados/resueltos.
 */
import { onMounted } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { errorWhatsappLegible, textoPlantillaWhatsapp, waPhone } from '../../../core/whatsapp'
import NotaDev from '../../../components/NotaDev.vue'
import { useAvisos } from '../composables/useAvisos'
import { useMensajesEntrantes } from '../composables/useMensajesEntrantes'
import type { AvisoSaliente } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { cargando, pendientes, fallidos, enviados, cargar, reintentar, marcarManual } = useAvisos()
const { cargando: cargandoRespuestas, sinLeer, leidos, cargar: cargarRespuestas, marcarLeido } = useMensajesEntrantes()
const { toast } = useNotify()

const PLANTILLA_LABEL: Record<string, string> = {
  recordatorio_cita: 'Recordatorio de cita',
  cita_agendada: 'Cita agendada',
  resultado_listo: 'Resultado listo',
  pago_confirmado: 'Pago confirmado',
}

/** `estado_entrega` llega del webhook de Meta en inglés. */
const ENTREGA: Record<string, string> = { sent: 'Enviado', delivered: 'Entregado', read: 'Leído', failed: 'No se entregó' }

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

/** Teléfono a usar: el que tiene hoy el paciente; si no se conoce, el que quedó en la fila. */
function telefonoDe(a: AvisoSaliente): string | null {
  return a.telefono_actual || a.telefono_destino
}

async function onReintentar(a: AvisoSaliente): Promise<void> {
  await reintentar(a.id, a.telefono_actual ? waPhone(a.telefono_actual) : null)
  toast('Vuelve a intentarse en el próximo ciclo', 'ok')
}

function onEnviarAMano(a: AvisoSaliente): void {
  const ph = waPhone(telefonoDe(a))
  if (!ph) {
    toast('Esta fila no tiene un teléfono válido', 'err')
    return
  }
  const texto = textoPlantillaWhatsapp(a.plantilla, a.variables)
  window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(texto), '_blank', 'noopener')
  void marcarManual(a.id)
}

function fmtTel(tel: string): string {
  return tel.startsWith('+') ? tel : '+' + tel
}

onMounted(() => {
  cargar()
  cargarRespuestas()
})
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else>
    <NotaAyuda class="u-fs-12 u-mb-14">
      Los avisos al paciente (cita agendada, recordatorio, resultado listo, pago confirmado) salen solos por WhatsApp. Si alguno no se puede enviar, aparece en
      <b>Fallidos</b> y lo podés mandar a mano desde tu WhatsApp.
    </NotaAyuda>
    <NotaDev>
      Envío automático vía Meta Cloud API. Sin cuenta de Meta activa para esta clínica, las filas quedan "pendiente" hasta que se
      configure. El error crudo de Meta está en el <code>title</code> de cada error.
    </NotaDev>

    <div class="card">
      <div class="card-h">Respuestas de pacientes — sin leer ({{ sinLeer.length }})</div>
      <div class="card-c">
        <div v-if="cargandoRespuestas" class="doc-empty">Cargando…</div>
        <div v-else-if="!sinLeer.length" class="doc-empty">Nada sin leer.</div>
        <div
          v-for="m in sinLeer"
          :key="m.id"
          class="caja-row avisos-resp"
        >
          <span
            v-if="m.texto?.startsWith('Botón: ')"
            class="a-badge avisos-badge-boton"
            >{{ m.texto.replace('Botón: ', '') }}</span
          >
          <div v-else>{{ m.texto || '(sin texto)' }}</div>
          <div class="u-suave u-fs-12">{{ fmtTel(m.telefono_origen) }}{{ m.patient_id ? '' : ' · sin match de ficha' }}</div>
          <div class="u-suave u-fs-12">{{ fmt(m.created_at) }}</div>
          <button class="btn avisos-btn" @click="marcarLeido(m.id)">Marcar leído</button>
        </div>
      </div>
    </div>

    <div v-if="leidos.length" class="card u-mt-14">
      <div class="card-h">Respuestas de pacientes — ya leídas ({{ leidos.length }})</div>
      <div class="card-c">
        <div
          v-for="m in leidos.slice(0, 20)"
          :key="m.id"
          class="caja-row avisos-leido"
        >
          <div>{{ m.texto || '(sin texto)' }}</div>
          <div class="u-suave u-fs-12">{{ fmtTel(m.telefono_origen) }}</div>
          <div class="u-suave u-fs-12">{{ fmt(m.created_at) }}</div>
        </div>
      </div>
    </div>

    <div class="card u-mt-14">
      <div class="card-h">Fallidos — necesitan intervención ({{ fallidos.length }})</div>
      <div class="card-c">
        <div v-if="!fallidos.length" class="doc-empty">Nada fallido.</div>
        <div v-for="a in fallidos" :key="a.id" class="caja-row avisos-fallido">
          <div>
            <div>{{ PLANTILLA_LABEL[a.plantilla] || a.plantilla }}</div>
            <div class="u-suave u-fs-12">{{ a.variables.nombre || '—' }} · {{ telefonoDe(a) || 'sin teléfono' }}</div>
          </div>
          <div class="u-peligro u-fs-12" :title="a.error || ''">{{ errorWhatsappLegible(a.error) }}</div>
          <div class="u-suave u-fs-12">{{ fmt(a.created_at) }} · {{ a.intentos }} intento(s)</div>
          <div class="u-flex u-gap-6">
            <button class="btn avisos-btn" @click="onReintentar(a)">Reintentar</button>
            <button class="btn btn-primary avisos-btn" @click="onEnviarAMano(a)">Enviar a mano</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card u-mt-14">
      <div class="card-h">Pendientes ({{ pendientes.length }})</div>
      <div class="card-c">
        <div v-if="!pendientes.length" class="doc-empty">Nada pendiente.</div>
        <div v-for="a in pendientes" :key="a.id" class="caja-row avisos-pend">
          <div>{{ PLANTILLA_LABEL[a.plantilla] || a.plantilla }}</div>
          <div class="u-suave">
            {{ a.variables.nombre || '—' }} · {{ telefonoDe(a) || 'sin teléfono' }}
            <div v-if="a.error" class="avisos-reint" :title="a.error">Reintentando ({{ a.intentos }}) · {{ errorWhatsappLegible(a.error) }}</div>
          </div>
          <div class="u-suave u-fs-12">{{ fmt(a.created_at) }}</div>
        </div>
      </div>
    </div>

    <div class="card u-mt-14">
      <div class="card-h">Enviados / resueltos ({{ enviados.length }})</div>
      <div class="card-c">
        <div v-if="!enviados.length" class="doc-empty">Todavía nada enviado.</div>
        <div v-for="a in enviados" :key="a.id" class="caja-row avisos-env">
          <div>{{ PLANTILLA_LABEL[a.plantilla] || a.plantilla }}</div>
          <div class="u-suave">{{ a.variables.nombre || '—' }}</div>
          <div class="u-suave u-fs-12">{{ a.enviado_at ? fmt(a.enviado_at) : '—' }}</div>
          <div><span class="a-badge avisos-badge-ok">{{ a.estado === 'manual' ? 'Manual' : ENTREGA[a.estado_entrega || ''] || 'Enviado' }}</span></div>
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.avisos-resp{grid-template-columns:auto 1fr auto auto;align-items:center;gap:10px}
.avisos-leido{grid-template-columns:1fr auto auto;align-items:center;gap:10px;opacity:0.7}
.avisos-fallido{grid-template-columns:1fr 1fr 1fr auto;align-items:center}
.avisos-pend{grid-template-columns:1fr 1fr auto}
.avisos-env{grid-template-columns:1fr 1fr 1fr auto}
.avisos-badge-boton{background:#8a5f0b;color:#fff;padding:2px 8px;border-radius:10px;font-size:11px;white-space:nowrap}
.avisos-badge-ok{background:#0b6b3a;color:#fff;padding:2px 8px;border-radius:10px;font-size:11px}
.avisos-btn{padding:4px 10px}
.avisos-reint{color:#a86400;font-size:12px}
</style>
