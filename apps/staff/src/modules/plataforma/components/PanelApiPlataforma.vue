<script setup lang="ts">
/**
 * Plataforma → API: claves de terceros para la API v1 (PLAN_API_TERCEROS.md
 * §3.2). La clave en claro se ve una sola vez, al crearla; después solo su
 * prefijo. Una clave de **prueba** solo puede usar clínicas DEMO (la base lo
 * exige): así nada llega a pacientes reales.
 */
import { computed, onMounted, reactive, ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { DIRECTORIO_URL } from '@redmedica/supabase-client'
import * as api from '../api'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const props = defineProps<{ clinicas: api.ClinicaPlataforma[] }>()
const { toast } = useNotify()

const clientes = ref<api.ClienteApi[]>([])
const cargando = ref(false)
const creando = ref(false)
const guardando = ref(false)
const claveNueva = ref<string | null>(null)
const form = reactive({ nombre: '', contacto: '', entorno: 'prueba' as 'prueba' | 'produccion', organizaciones: [] as string[], reservar: true, cancelar: true, limite: 60 })

const PERMISO: Record<string, string> = { leer: 'Ver', reservar: 'Reservar', cancelar: 'Cancelar' }
const elegibles = computed(() => props.clinicas.filter((c) => (form.entorno === 'prueba' ? c.demo : c.en_directorio)))
const docUrl = new URL('api-docs/index.html', new URL(DIRECTORIO_URL, window.location.href)).href

async function cargar(): Promise<void> {
  cargando.value = true
  const r = await api.listarClientesApi()
  cargando.value = false
  if (!r.ok) return toast(r.error, 'err')
  clientes.value = r.clientes
}

function abrir(): void {
  Object.assign(form, { nombre: '', contacto: '', entorno: 'prueba', organizaciones: [], reservar: true, cancelar: true, limite: 60 })
  claveNueva.value = null
  creando.value = true
}

async function crear(): Promise<void> {
  if (form.nombre.trim().length < 3) return toast('Poné el nombre del tercero', 'err')
  if ((form.reservar || form.cancelar) && !form.organizaciones.length) return toast('Elegí al menos una clínica donde pueda reservar', 'err')
  guardando.value = true
  const r = await api.crearClienteApi({
    nombre: form.nombre.trim(),
    contacto: form.contacto.trim(),
    entorno: form.entorno,
    organizaciones: form.organizaciones,
    permisos: ['leer', ...(form.reservar ? ['reservar'] : []), ...(form.cancelar ? ['cancelar'] : [])],
    limite: form.limite,
  })
  guardando.value = false
  if (!r.ok) return toast(r.error, 'err')
  claveNueva.value = r.clave
  await cargar()
}

async function revocar(c: api.ClienteApi): Promise<void> {
  if (!confirm(`¿Revocar la clave de ${c.nombre}? Deja de funcionar al instante y no se puede reactivar (habría que crear otra).`)) return
  const r = await api.revocarClienteApi(c.id)
  if (!r.ok) return toast(r.error || 'No se pudo revocar', 'err')
  toast('Clave revocada', 'ok')
  await cargar()
}

function copiar(t: string): void {
  void navigator.clipboard?.writeText(t).then(() => toast('Copiada', 'ok'))
}

onMounted(cargar)
</script>

<template>
  <NotaAyuda class="u-mb-12">
    Claves para que sistemas externos (web de una clínica, chatbot, aseguradora) consulten disponibilidad y reserven horas. Solo ven lo que ya es público en el
    directorio, nunca datos clínicos.
  </NotaAyuda>
  <div class="u-fila u-entre u-mb-10">
    <a :href="docUrl" target="_blank" rel="noopener">Documentación de la API ↗</a>
    <button class="btn btn-primary" @click="abrir">+ Nueva clave</button>
  </div>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else class="panel">
    <div class="panel-c u-scroll-x">
      <table class="audit-table api-tabla">
        <thead>
          <tr><th>Tercero</th><th>Clave</th><th>Entorno</th><th>Puede</th><th>Clínicas</th><th>Uso</th><th></th></tr>
        </thead>
        <tbody>
          <tr v-for="c in clientes" :key="c.id" :style="{ opacity: c.activa ? 1 : 0.55 }">
            <td><b>{{ c.nombre }}</b><div v-if="c.contacto" class="u-fs-11 u-suave">{{ c.contacto }}</div></td>
            <td class="api-prefijo">{{ c.prefijo }}…</td>
            <td>{{ c.entorno === 'prueba' ? 'Prueba' : 'Producción' }}</td>
            <td>{{ c.permisos.map((p) => PERMISO[p] || p).join(', ') }}</td>
            <td class="u-fs-12">{{ c.clinicas.map((x) => x.nombre).join(', ') || 'Solo lectura de la red' }}</td>
            <td class="u-fs-12">
              {{ c.llamadas_24h }} llamadas (24 h) · {{ c.reservas }} reservas
              <div class="u-suave">{{ c.ultimo_uso_at ? 'Último uso ' + fmtDateTime(c.ultimo_uso_at) : 'Sin uso todavía' }}</div>
            </td>
            <td class="u-derecha">
              <button v-if="c.activa" class="btn btn-ghost api-revocar" @click="revocar(c)">Revocar</button>
              <span v-else class="u-fs-12">Revocada</span>
            </td>
          </tr>
          <tr v-if="!clientes.length"><td colspan="7" class="u-centro u-suave">Todavía no hay claves.</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <Modal v-model:open="creando" title="Nueva clave de API" :close-on-backdrop="!claveNueva">
    <template v-if="claveNueva">
      <div class="note note-ok u-mb-10"><b>Copiala ahora.</b> Por seguridad no se vuelve a mostrar: si se pierde, hay que revocarla y crear otra.</div>
      <div class="u-fila u-gap-8">
        <code class="api-clave">{{ claveNueva }}</code>
        <button class="btn btn-primary" @click="copiar(claveNueva)">Copiar</button>
      </div>
    </template>
    <template v-else>
      <div class="field"><label for="ak-n">Tercero</label><input id="ak-n" v-model="form.nombre" placeholder="ej: Web del Centro Médico X" /></div>
      <div class="field"><label for="ak-c">Contacto técnico</label><input id="ak-c" v-model="form.contacto" placeholder="correo o teléfono de quien la usa" /></div>
      <div class="row-2">
        <div class="field">
          <label for="ak-e">Entorno</label>
          <select id="ak-e" v-model="form.entorno" @change="form.organizaciones = []">
            <option value="prueba">Prueba (solo clínicas DEMO)</option>
            <option value="produccion">Producción</option>
          </select>
        </div>
        <div class="field"><label for="ak-l">Límite por minuto</label><input id="ak-l" v-model.number="form.limite" type="number" min="1" max="1000" /></div>
      </div>
      <div class="field">
        <label>Puede</label>
        <label class="check-row"><input type="checkbox" checked disabled /> Ver profesionales y disponibilidad</label>
        <label class="check-row"><input v-model="form.reservar" type="checkbox" /> Reservar horas</label>
        <label class="check-row"><input v-model="form.cancelar" type="checkbox" /> Cancelar las horas que reservó</label>
      </div>
      <div class="field">
        <label>Clínicas donde puede reservar</label>
        <div class="api-lista-clinicas">
          <label v-for="c in elegibles" :key="c.id" class="check-row"><input v-model="form.organizaciones" type="checkbox" :value="c.id" /> {{ c.nombre }}</label>
          <div v-if="!elegibles.length" class="u-fs-13 u-suave">{{ form.entorno === 'prueba' ? 'No hay clínicas DEMO.' : 'Ninguna clínica está en el directorio todavía.' }}</div>
        </div>
      </div>
    </template>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="creando = false">{{ claveNueva ? 'Listo' : 'Cancelar' }}</button>
      <button v-if="!claveNueva" class="btn btn-primary" :disabled="guardando" @click="crear">Crear clave</button>
    </template>
  </Modal>
</template>

<style scoped>
.api-tabla{min-width:860px}
.api-prefijo{font-family:monospace}
/* .btn.: le gana a .btn-ghost:hover (0,2,0), que cambiaba el color a --ink */
.btn.api-revocar{padding:3px 10px;color:var(--danger)}
.api-clave{flex:1;word-break:break-all;background:var(--surface-2);padding:10px;border-radius:8px}
.api-lista-clinicas{max-height:180px;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 10px}
</style>
