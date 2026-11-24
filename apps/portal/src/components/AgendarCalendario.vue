<script setup lang="ts">
/**
 * Calendario mes → día → hora para agendar una teleconsulta — igual a
 * `pintarAgenda()`/`confirmarHora()` de portal.html:2599-2702.
 */
import { computed } from 'vue'
import { fecha } from '@redmedica/date-utils'
import { ir } from '../core/estado'
import { useAgendarTelemedicina } from '../core/agendarTelemedicina'
import { usePerfilMedico } from '../core/perfilMedico'
import { usePrevision } from '../core/prevision'
import SelectorPrevision from './SelectorPrevision.vue'

const {
  minutos,
  porDia,
  mes,
  dia,
  hora,
  motivo,
  confirmando,
  mensajeConfirmar,
  resultado,
  horasDelDia,
  moverMes,
  elegirDia,
  elegirHora,
  confirmar,
} = useAgendarTelemedicina()
const { cerrar: cerrarPerfil, abiertoId } = usePerfilMedico()
/** Antes de confirmar se ve cuánto sale con la previsión elegida: es lo que queda en la cita. */
const { textoTarifa } = usePrevision()
const tarifa = computed(() => (abiertoId.value ? textoTarifa(abiertoId.value) : null))

const HOY_K = (() => {
  const h = new Date()
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`
})()

const nombreMes = computed(() => mes.value?.toLocaleDateString('es', { month: 'long', year: 'numeric' }) || '')
const fechaLarga = computed(() =>
  dia.value ? new Date(dia.value + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }) : ''
)

const celdas = computed(() => {
  if (!mes.value) return []
  const anio = mes.value.getFullYear()
  const m = mes.value.getMonth()
  const primero = new Date(anio, m, 1)
  const cuantos = new Date(anio, m + 1, 0).getDate()
  const vacios = (primero.getDay() + 6) % 7 // la semana arranca en lunes
  const out: Array<{ dia?: number; k?: string; libres: number; hoy: boolean; sel: boolean } | null> = []
  for (let i = 0; i < vacios; i++) out.push(null)
  for (let d = 1; d <= cuantos; d++) {
    const k = `${anio}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    out.push({ dia: d, k, libres: (porDia.value[k] || []).length, hoy: k === HOY_K, sel: dia.value === k })
  }
  return out
})

const hayAntes = computed(() => {
  if (!mes.value) return false
  const mesK = `${mes.value.getFullYear()}-${String(mes.value.getMonth() + 1).padStart(2, '0')}`
  return mesK > HOY_K.slice(0, 7)
})
const hayDespues = computed(() => {
  if (!mes.value) return false
  const claves = Object.keys(porDia.value).sort()
  const ultimo = claves[claves.length - 1]?.slice(0, 7) || ''
  const mesK = `${mes.value.getFullYear()}-${String(mes.value.getMonth() + 1).padStart(2, '0')}`
  return mesK < ultimo
})

const soloHora = (s: string): string => new Date(s).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })

function verMisVideollamadas(): void {
  cerrarPerfil()
  ir('teleconsultas')
}
</script>

<template>
  <div v-if="resultado" class="aviso ok">
    <b>Listo.</b> Teleconsulta con {{ resultado.medico }} en {{ resultado.clinica }} el {{ fecha(resultado.inicio, true) }}.
    <button class="btn btn-full btn-sm mt-60" @click="verMisVideollamadas">Ver mis videollamadas</button>
  </div>

  <div v-else class="card">
    <div class="cal-cab">
      <button type="button" class="cal-nav" :disabled="!hayAntes" @click="moverMes(-1)">‹</button>
      <div class="cal-mes">{{ nombreMes }}</div>
      <button type="button" class="cal-nav" :disabled="!hayDespues" @click="moverMes(1)">›</button>
    </div>
    <div class="cal-dow"><span v-for="(d, i) in ['L', 'M', 'M', 'J', 'V', 'S', 'D']" :key="i">{{ d }}</span></div>
    <div class="cal-grid">
      <template v-for="(c, i) in celdas" :key="i">
        <div v-if="!c"></div>
        <button
          v-else-if="c.libres"
          type="button"
          class="dia hay"
          :class="{ sel: c.sel, hoy: c.hoy }"
          @click="elegirDia(c.k!)"
        >
          {{ c.dia }}<span class="pun"></span>
        </button>
        <div v-else class="dia no" :class="{ hoy: c.hoy }">{{ c.dia }}</div>
      </template>
    </div>
    <p class="agc-nota">Los días con punto tienen horarios libres.</p>

    <div v-if="dia" class="agc-dia">
      <div class="agc-fecha">{{ fechaLarga }}</div>
      <div class="agc-sub">
        {{ horasDelDia.length }} {{ horasDelDia.length === 1 ? 'horario libre' : 'horarios libres' }} · {{ minutos }} min cada consulta
      </div>
      <div class="horas">
        <button v-for="s in horasDelDia" :key="s" type="button" class="hora" :class="{ sel: hora === s }" @click="elegirHora(s)">
          {{ soloHora(s) }}
        </button>
      </div>
      <div class="campo agc-campo">
        <label>¿Qué te pasa?</label>
        <textarea v-model="motivo" rows="2" maxlength="500" placeholder="Contale brevemente el motivo, así llega preparado"></textarea>
      </div>
      <SelectorPrevision />
      <div v-if="tarifa?.monto" class="precio-prev agc-precio">
        <span>Vas a pagar</span> <b>{{ tarifa.monto }}</b>
        <span class="et-prev" :class="{ conv: tarifa.convenio }">{{ tarifa.etiqueta }}</span>
      </div>
      <div v-if="mensajeConfirmar" class="aviso err mb-60">{{ mensajeConfirmar }}</div>
      <button class="btn btn-full" :disabled="!hora || confirmando" @click="confirmar">
        {{ confirmando ? 'Agendando…' : hora ? `Confirmar ${soloHora(hora)}` : 'Elegí un horario arriba' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.agc-nota{font-size:.75rem;color:var(--gris-2);text-align:center;margin:.5rem 0 0}
.agc-dia{border-top:1px solid var(--linea);margin-top:.85rem;padding-top:.85rem}
.agc-fecha{font-weight:700;font-size:.92rem;margin-bottom:.1rem;text-transform:capitalize}
.agc-sub{font-size:.78rem;color:var(--gris-2);margin-bottom:.6rem}
.agc-campo{margin:.9rem 0 .6rem}
.agc-precio{margin:-.3rem 0 .7rem}
</style>
