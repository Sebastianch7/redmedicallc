<script setup lang="ts">
/**
 * Tasa BCV (Bs por 1 USD). La toma sola la Edge Function `tasa-bcv` tres veces por día; acá se ve la vigente, las
 * últimas, y se corrige a mano si hace falta (con motivo, queda quién y cuándo). Una corrección nunca la pisa la toma
 * automática. Con la tasa vieja (más de 4 días) no se puede cobrar en bolívares: por eso se avisa arriba.
 */
import { onMounted, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { sb } from '../../../core/supabase'

interface Tasa {
  fecha: string
  tasa: number
  fuente: 'bcv' | 'manual'
  tasa_bcv: number | null
  motivo: string | null
  corregida_at: string | null
}

const { toast } = useNotify()
const tasas = ref<Tasa[]>([])
const vigente = ref<{ tasa: number; fecha: string; fuente: string; vieja: boolean } | null>(null)
/** Hasta que responde la base no se dice nada: "no hay tasa" mientras carga sería una falsa alarma. */
const cargando = ref(true)
const corrigiendo = ref(false)
const fecha = ref('')
const valor = ref('')
const motivo = ref('')
const guardando = ref(false)

// es-CL separa miles también con 4 cifras (886,2271 · 8.862,27), igual que el portal.
const n = (v: number | null) => (v == null ? '—' : Number(v).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 4 }))

async function cargar(): Promise<void> {
  const [a, l] = await Promise.all([
    sb.rpc('tasa_actual', { p_moneda: 'VES' }),
    sb.from('tasas_cambio').select('fecha,tasa,fuente,tasa_bcv,motivo,corregida_at').eq('moneda', 'VES').order('fecha', { ascending: false }).limit(10),
  ])
  const r = a.data as { ok?: boolean; tasa?: number; fecha?: string; fuente?: string; vieja?: boolean } | null
  vigente.value = r?.ok ? { tasa: Number(r.tasa), fecha: String(r.fecha), fuente: String(r.fuente), vieja: Boolean(r.vieja) } : null
  tasas.value = (l.data as Tasa[] | null) || []
  cargando.value = false
}

function abrir(): void {
  corrigiendo.value = true
  fecha.value = vigente.value?.fecha || new Date().toISOString().slice(0, 10)
  valor.value = vigente.value ? String(vigente.value.tasa) : ''
  motivo.value = ''
}

async function guardar(): Promise<void> {
  const t = parseFloat(valor.value.replace(/\./g, '').replace(',', '.'))
  if (!(t > 0)) return void toast('Poné la tasa (Bs por 1 USD)', 'err')
  if (!motivo.value.trim()) return void toast('Poné el motivo de la corrección', 'err')
  guardando.value = true
  const { data, error } = await sb.rpc('tasa_corregir', { p_fecha: fecha.value, p_tasa: t, p_motivo: motivo.value.trim(), p_moneda: 'VES' })
  guardando.value = false
  const r = data as { ok?: boolean; error?: string } | null
  if (error || !r?.ok) return void toast(error?.message || r?.error || 'No se pudo guardar', 'err')
  toast('Tasa corregida', 'ok')
  corrigiendo.value = false
  await cargar()
}

onMounted(cargar)
</script>

<template>
  <div class="panel">
    <div class="panel-h u-fila u-entre">
      <span>Tasa BCV (Bs por 1 USD)</span>
      <button v-if="!corrigiendo" class="btn btn-ghost tasa-corregir" @click="abrir">Corregir</button>
    </div>
    <div class="panel-c">
      <div v-if="cargando" class="list-empty">Cargando…</div>
      <div v-else-if="!vigente" class="pt-alert pt-alert-danger tasa-alerta">Todavía no hay tasa cargada: no se puede cobrar en bolívares.</div>
      <div v-else-if="vigente.vieja" class="pt-alert pt-alert-danger tasa-alerta">
        La última tasa es del {{ vigente.fecha }}: está vieja y no se puede cobrar en bolívares. Revisá la toma automática o cargala a mano.
      </div>
      <div v-if="vigente" class="tasa-valor">
        {{ n(vigente.tasa) }} <span class="tasa-rige">rige desde el {{ vigente.fecha }} · {{ vigente.fuente === 'manual' ? 'corregida a mano' : 'BCV' }}</span>
      </div>

      <div v-if="corrigiendo" class="tasa-form">
        <div class="field u-m-0"><label for="tasa-f">Fecha valor</label><input id="tasa-f" v-model="fecha" type="date" /></div>
        <div class="field tasa-campo-valor"><label for="tasa-v">Tasa</label><input id="tasa-v" v-model="valor" inputmode="decimal" /></div>
        <div class="field tasa-campo-motivo">
          <label for="tasa-m">Motivo</label><input id="tasa-m" v-model="motivo" maxlength="200" placeholder="Ej.: la web del BCV publicó con error" />
        </div>
        <button class="btn btn-primary" :disabled="guardando" @click="guardar">{{ guardando ? 'Guardando…' : 'Guardar' }}</button>
        <button class="btn btn-ghost" @click="corrigiendo = false">Cancelar</button>
      </div>

      <table v-if="tasas.length" class="audit-table u-mt-12">
        <thead><tr><th>Fecha valor</th><th>Tasa</th><th>Origen</th></tr></thead>
        <tbody>
          <tr v-for="t in tasas" :key="t.fecha">
            <td>{{ t.fecha }}</td>
            <td>{{ n(t.tasa) }}</td>
            <td>
              <template v-if="t.fuente === 'manual'">
                Corregida {{ t.corregida_at ? fmtDateTime(t.corregida_at) : '' }} · {{ t.motivo }}
                <span v-if="t.tasa_bcv" class="u-suave">(BCV publicó {{ n(t.tasa_bcv) }})</span>
              </template>
              <template v-else>BCV</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.tasa-corregir{padding:3px 10px}
.tasa-alerta{margin:0 0 10px}
.tasa-valor{font-size:22px;font-weight:700}
.tasa-rige{font-size:12px;font-weight:500;color:var(--ink-soft)}
.tasa-form{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:12px}
/* .field.: le gana a .panel-c .field{margin-bottom:10px} (0,2,0) */
.field.tasa-campo-valor{margin:0;width:140px}
.field.tasa-campo-motivo{margin:0;flex:1 1 220px}
</style>
