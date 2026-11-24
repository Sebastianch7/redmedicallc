<script setup lang="ts">
/**
 * Pagos a RedMédica (membresías de pacientes y de médicos, mensualidades de clínicas). Los manuales (pago móvil,
 * transferencia, Zelle, Binance) pasan por pendiente → en revisión → confirmado/rechazado, y queda quién y cuándo. Al
 * confirmar se activa la membresía (una sola vez, aunque se confirme dos veces). El monto "a cobrar" lo calculó el
 * servidor; el "declarado" es lo que escribió quien pagó: si no coinciden, se marca.
 */
import { computed, onMounted, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { sb } from '../../../core/supabase'
import { abrirComprobante } from '../../../core/comprobantes'
import { decidirPagoRpc } from '../../administracion/api'
import PanelTasaPlataforma from './PanelTasaPlataforma.vue'

interface PagoPlataforma {
  id: string
  concepto: string
  plan: string | null
  monto: number
  moneda: string
  monto_declarado: number | null
  monto_base: number | null
  moneda_base: string | null
  tasa: number | null
  tasa_fecha: string | null
  estado: string
  referencia: string | null
  comprobante: string | null
  proveedor: string
  metodo: string | null
  creado: string
  resuelto: string | null
  revisado: string | null
  revisado_por: string | null
  confirmado_por: string | null
  motivo: string | null
  quien: string | null
  email: string | null
  clinica: string | null
}

const emit = defineEmits<{ cuantos: [n: number] }>()
const { toast } = useNotify()
const cargando = ref(false)
const pagos = ref<PagoPlataforma[]>([])
const decidiendo = ref<string | null>(null)
const PENDIENTES = ['esperando', 'en_revision']
const pendientes = computed(() => pagos.value.filter((p) => PENDIENTES.includes(p.estado)))
const resueltos = computed(() => pagos.value.filter((p) => !PENDIENTES.includes(p.estado)))

const CONCEPTO: Record<string, string> = {
  plan_paciente: 'Membresía de paciente',
  membresia_medico: 'Membresía de médico',
  mensualidad_clinica: 'Mensualidad de clínica',
}
const METODO: Record<string, string> = { pago_movil: 'Pago Móvil', transferencia: 'Transferencia', zelle: 'Zelle', binance: 'Binance', tarjeta: 'Tarjeta' }
const ESTADO: Record<string, { texto: string; color: string }> = {
  esperando: { texto: 'Pendiente', color: '#8a5f0b' },
  en_revision: { texto: 'En revisión', color: '#1d4ed8' },
  confirmado: { texto: 'Confirmado', color: '#0b6b3a' },
  rechazado: { texto: 'Rechazado', color: '#b0413e' },
  anulado: { texto: 'Anulado', color: '#6b7280' },
}

// es-CL separa miles también con 4 cifras (8.862,27), igual que el portal; la tasa va con sus 4 decimales.
const n = (v: number | null | undefined) => Number(v ?? 0).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const nTasa = (v: number | null | undefined) => Number(v ?? 0).toLocaleString('es-CL', { maximumFractionDigits: 4 })
const difiere = (p: PagoPlataforma) => p.monto_declarado != null && Math.abs(Number(p.monto_declarado) - Number(p.monto)) > 0.009

async function cargar(): Promise<void> {
  cargando.value = true
  const { data, error } = await sb.rpc('plataforma_pagos')
  cargando.value = false
  const r = data as { ok?: boolean; error?: string; pagos?: PagoPlataforma[] } | null
  if (error || !r?.ok) return void toast(error?.message || r?.error || 'No se pudieron cargar los pagos', 'err')
  pagos.value = r.pagos || []
  emit('cuantos', pendientes.value.length)
}

async function tomar(p: PagoPlataforma): Promise<void> {
  decidiendo.value = p.id
  const { data, error } = await sb.rpc('pago_tomar_revision', { p_pago: p.id })
  decidiendo.value = null
  const r = data as { ok?: boolean; error?: string } | null
  if (error || !r?.ok) toast(error?.message || r?.error || 'No se pudo tomar', 'err')
  await cargar()
}

async function decidir(p: PagoPlataforma, confirmar: boolean): Promise<void> {
  let motivo: string | null = null
  if (confirmar) {
    const aviso = difiere(p) ? `\n\nOjo: declaró ${p.moneda} ${n(p.monto_declarado)} y se esperaba ${p.moneda} ${n(p.monto)}.` : ''
    const efecto = p.concepto === 'mensualidad_clinica' ? '' : ' Se activa la membresía.'
    if (!confirm(`¿Confirmar ${p.moneda} ${n(p.monto)} de ${p.quien || 'este pago'}?${efecto}${aviso}`)) return
  } else {
    motivo = prompt('¿Por qué no se pudo verificar? Lo va a leer quien pagó.')
    if (!motivo || !motivo.trim()) return
  }
  decidiendo.value = p.id
  const r = await decidirPagoRpc(p.id, confirmar, motivo)
  decidiendo.value = null
  if (!r.ok) return void toast(r.error || 'No se pudo registrar', 'err')
  toast(confirmar ? 'Pago confirmado' : 'Pago rechazado', 'ok')
  await cargar()
}

async function verComprobante(ruta: string): Promise<void> {
  const e = await abrirComprobante(ruta)
  if (e) toast(e, 'err')
}

onMounted(cargar)
</script>

<template>
  <PanelTasaPlataforma />

  <div class="panel u-mt-14">
    <div class="panel-h">Por verificar ({{ pendientes.length }})</div>
    <div class="panel-c">
      <div v-if="cargando && !pagos.length" class="list-empty">Cargando…</div>
      <div v-else-if="!pendientes.length" class="list-empty">No hay pagos por verificar.</div>
      <table v-else class="audit-table">
        <thead>
          <tr><th>Quién</th><th>Qué</th><th>A cobrar</th><th>Cómo</th><th>Estado</th><th class="pagos-col-acciones"></th></tr>
        </thead>
        <tbody>
          <tr v-for="p in pendientes" :key="p.id">
            <td>
              <b>{{ p.quien || '—' }}</b>
              <div class="u-fs-11 u-suave">{{ p.email || (p.concepto !== 'plan_paciente' ? p.clinica : '') || '' }}</div>
            </td>
            <td>{{ CONCEPTO[p.concepto] || p.concepto }}<div class="u-fs-11 u-suave">{{ fmtDateTime(p.creado) }}</div></td>
            <td class="u-nowrap">
              <b>{{ p.moneda }} {{ n(p.monto) }}</b>
              <div v-if="p.tasa" class="u-fs-11 u-suave">{{ p.moneda_base }} {{ n(p.monto_base) }} × {{ nTasa(p.tasa) }} (BCV {{ p.tasa_fecha }})</div>
              <div v-if="difiere(p)" class="pagos-difiere">Declaró {{ p.moneda }} {{ n(p.monto_declarado) }}</div>
            </td>
            <td>
              {{ METODO[p.metodo || ''] || p.metodo || p.proveedor }}
              <div class="u-fs-11 u-suave">Ref. {{ p.referencia || '—' }}</div>
              <a v-if="p.comprobante" href="#" class="u-fs-11" @click.prevent="verComprobante(p.comprobante)">Ver comprobante</a>
            </td>
            <td>
              <span class="pill-status" :style="{ color: ESTADO[p.estado]?.color }">{{ ESTADO[p.estado]?.texto || p.estado }}</span>
              <div v-if="p.estado === 'en_revision'" class="u-fs-11 u-suave">{{ p.revisado_por || '' }} · {{ p.revisado ? fmtDateTime(p.revisado) : '' }}</div>
              <div v-if="p.motivo" class="pagos-motivo">{{ p.motivo }}</div>
            </td>
            <td>
              <button v-if="p.estado === 'esperando'" class="btn btn-ghost pagos-accion" :disabled="decidiendo === p.id" @click="tomar(p)">Revisar</button>
              <button class="btn btn-primary pagos-accion" :disabled="decidiendo === p.id" @click="decidir(p, true)">Confirmar</button>
              <button class="btn btn-ghost pagos-accion" :disabled="decidiendo === p.id" @click="decidir(p, false)">Rechazar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <div class="panel u-mt-14">
    <div class="panel-h">Resueltos</div>
    <div class="panel-c">
      <div v-if="!resueltos.length" class="list-empty">Todavía no hay pagos resueltos.</div>
      <table v-else class="audit-table">
        <thead>
          <tr><th>Quién</th><th>Qué</th><th>Monto</th><th>Cómo</th><th>Estado</th><th>Cuándo</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in resueltos" :key="p.id">
            <td>{{ p.quien || '—' }}</td>
            <td>{{ CONCEPTO[p.concepto] || p.concepto }}</td>
            <td class="u-nowrap">
              {{ p.moneda }} {{ n(p.monto) }}
              <div v-if="p.tasa" class="u-fs-11 u-suave">tasa {{ nTasa(p.tasa) }} ({{ p.tasa_fecha }})</div>
            </td>
            <td>{{ p.proveedor === 'flow' ? 'Tarjeta (Flow)' : METODO[p.metodo || ''] || p.metodo || 'Transferencia' }}</td>
            <td>
              <span class="pill-status" :style="{ color: ESTADO[p.estado]?.color }">{{ ESTADO[p.estado]?.texto || p.estado }}</span>
              <div v-if="p.confirmado_por && p.estado !== 'anulado'" class="u-fs-11 u-suave">por {{ p.confirmado_por }}</div>
              <div v-if="p.motivo" class="u-fs-11 u-suave">{{ p.motivo }}</div>
            </td>
            <td class="u-nowrap">{{ fmtDateTime(p.resuelto || p.creado) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.pagos-col-acciones{width:210px}
.pagos-difiere{font-size:11px;color:#b0413e;font-weight:600}
.pagos-motivo{font-size:11px;color:#b0413e}
.pagos-accion{padding:4px 10px}
</style>
