<script setup lang="ts">
/**
 * "Pagos por verificar" — igual a `openPagos()`/`cargarPagos()`/
 * `decidirPago()` de index.html:8879-8940, :9050-9063. El rechazo exige
 * motivo (`prompt()` nativo, igual al original — el paciente lo va a ver);
 * confirmar pide `confirm()` nativo antes de mandar el RPC.
 */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { ctrlDateTime } from '../helpers'
import { PAGO_METODO } from '../constants'
import { tienePermiso } from '../../../core/roleAccess'
import { abrirComprobante } from '../../../core/comprobantes'
import { usePagos } from '../composables/usePagos'
import type { Pago } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { modalAbierto, lista, cargando, cerrar, decidir } = usePagos()
const { toast } = useNotify()

const PENDIENTE = ['esperando', 'en_revision']
const CONCEPTO: Record<string, string> = { membresia_medico: 'Membresía de médico', mensualidad_clinica: 'Mensualidad de la clínica' }

function color(p: Pago): string {
  return p.estado === 'confirmado' ? 'var(--st-agendada)' : p.estado === 'rechazado' ? 'var(--danger)' : 'var(--atencion)'
}
/** Los que se le pagan a RedMédica (membresías, mensualidad) los verifica la plataforma, no la clínica. */
const deRedmedica = (p: Pago) => p.cuentas_cobro?.titular === 'redmedica'
const difiere = (p: Pago) => p.monto_declarado != null && Math.abs(Number(p.monto_declarado) - Number(p.monto)) > 0.009

async function verComprobante(ruta: string): Promise<void> {
  const e = await abrirComprobante(ruta)
  if (e) toast(e, 'err')
}

/** Igual a `decidirPago()` de index.html:9050-9063. */
async function onDecidir(p: Pago, confirmar: boolean): Promise<void> {
  let motivo: string | null = null
  if (!confirmar) {
    motivo = prompt('¿Por qué se rechaza? El paciente va a ver este motivo.')
    if (motivo === null) return
    if (!motivo.trim()) {
      toast('Poné un motivo: el paciente necesita saber qué corregir', 'err')
      return
    }
  } else if (!confirm('¿Confirmar este pago? El paciente va a poder entrar a la videollamada.')) {
    return
  }

  const r = await decidir(p.id, confirmar, motivo)
  if (!r.ok) {
    toast(r.error || 'No se pudo registrar', 'err')
    return
  }
  toast(confirmar ? 'Pago confirmado' : 'Pago rechazado', 'ok')
}
</script>

<template>
  <Modal :open="modalAbierto" title="Pagos por verificar" size="xl" @update:open="cerrar">
    <NotaAyuda>Comparó la referencia contra el movimiento en tu cuenta antes de confirmar. Al confirmar un pago de teleconsulta, el paciente puede entrar a la sala.</NotaAyuda>

    <div v-if="cargando" class="list-empty">Cargando…</div>
    <div v-else-if="!lista.length" class="list-empty">No hay pagos registrados.</div>
    <div v-else>
      <div v-for="p in lista" :key="p.id" class="note-entry" :style="{ borderLeft: '3px solid ' + color(p), paddingLeft: '10px' }">
        <div class="pagos-cab">
          <b>{{ p.appointments?.patients?.name || CONCEPTO[p.concepto || ''] || '—' }}</b>
          <span class="u-suave">{{ (p.cuentas_cobro && (PAGO_METODO[p.cuentas_cobro.metodo] || p.cuentas_cobro.metodo)) || '—' }}</span>
          <b class="pagos-monto">{{ p.moneda || p.cuentas_cobro?.moneda || '' }} {{ p.monto }}</b>
          <span v-if="difiere(p)" class="u-fs-12 u-peligro u-fw6">declaró {{ p.monto_declarado }}</span>
          <span v-if="p.tasa" class="u-fs-115 u-tenue">tasa BCV {{ p.tasa }} ({{ p.tasa_fecha }})</span>
          <span class="pagos-fecha">{{ ctrlDateTime(p.created_at) }}</span>
        </div>
        <div class="pagos-ref">
          Referencia: <b class="pagos-mono">{{ p.referencia || '—' }}</b>
          <template v-if="p.appointments?.starts_at"> · consulta del {{ ctrlDateTime(p.appointments.starts_at) }}</template>
          <template v-if="p.comprobante_url"> · <a href="#" @click.prevent="verComprobante(p.comprobante_url)">Ver comprobante</a></template>
        </div>
        <div v-if="p.estado === 'rechazado' && p.motivo_rechazo" class="u-fs-12 u-peligro u-mt-3">Rechazado: {{ p.motivo_rechazo }}</div>
        <template v-if="PENDIENTE.includes(p.estado)">
          <div v-if="deRedmedica(p)" class="u-fs-12 u-suave u-mt-6">
            {{ p.estado === 'en_revision' ? 'RedMédica lo está revisando.' : 'Lo verifica RedMédica.' }}
          </div>
          <div v-else-if="tienePermiso('pagos_decidir')" class="pagos-acciones">
            <button class="btn btn-primary pagos-btn" @click="onDecidir(p, true)">Confirmar</button>
            <button class="btn pagos-btn" @click="onDecidir(p, false)">Rechazar</button>
          </div>
          <div v-else class="u-fs-12 u-suave u-mt-6">Esperando que dirección o caja lo verifiquen. Avisales si el paciente está esperando.</div>
        </template>
        <div v-else class="u-fs-12 u-tenue u-mt-4">
          {{ p.estado === 'confirmado' ? 'Confirmado' : p.estado === 'anulado' ? 'Anulado' : 'Rechazado' }}
        </div>
      </div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn" @click="cerrar">Cerrar</button>
    </template>
  </Modal>
</template>

<style scoped>
.pagos-cab{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.pagos-monto{font-variant-numeric:tabular-nums}
.pagos-fecha{margin-left:auto;font-size:11.5px;color:var(--ink-faint)}
.pagos-ref{font-size:12.5px;color:var(--ink-soft);margin-top:2px}
.pagos-mono{font-family:ui-monospace, monospace}
.pagos-acciones{display:flex;gap:7px;margin-top:8px}
.pagos-btn{padding:6px 12px;font-size:12.5px}
</style>
