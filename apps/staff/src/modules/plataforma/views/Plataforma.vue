<script setup lang="ts">
/**
 * "Plataforma" — panel de la administración de RedMédica: qué clínicas
 * aparecen en el directorio y moderación de lo que se publica. Lo ve solo
 * quien está en `plataforma_admins`; la base vuelve a comprobarlo en cada acción.
 */
import { computed, onMounted, ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import * as api from '../api'
import PanelApiPlataforma from '../components/PanelApiPlataforma.vue'
import PanelPagosPlataforma from '../components/PanelPagosPlataforma.vue'

const { toast } = useNotify()
type Tab = 'clinicas' | 'publicaciones' | 'opiniones' | 'pagos' | 'api'
/** Transferencias a RedMédica esperando verificación (las informa el panel al cargar). */
const pagosEsperando = ref(0)
const tab = ref<Tab>('clinicas')
const cargando = ref(false)
const clinicas = ref<api.ClinicaPlataforma[]>([])
const publicaciones = ref<api.PublicacionPlataforma[]>([])
const opiniones = ref<api.OpinionPlataforma[]>([])

const pendientes = computed(() => clinicas.value.filter((c) => c.pendiente).length)
const denunciadas = computed(() => opiniones.value.filter((o) => o.denunciada).length)

async function cargar(): Promise<void> {
  cargando.value = true
  const [c, p, o] = await Promise.all([api.listarClinicas(), api.listarPublicaciones(), api.listarOpiniones()])
  cargando.value = false
  if (!c.ok) return toast(c.error, 'err')
  clinicas.value = c.clinicas
  if (p.ok) publicaciones.value = p.items
  if (o.ok) opiniones.value = o.items
}

function estadoClinica(c: api.ClinicaPlataforma): { texto: string; color: string } {
  if (c.pendiente) return { texto: 'Pide entrar', color: '#a86400' }
  if (c.estado === 'rechazada') return { texto: 'Rechazada', color: '#b0413e' }
  return c.en_directorio ? { texto: 'En el directorio', color: '#0b6b3a' } : { texto: 'Fuera del directorio', color: '#6b7280' }
}

// Ventana de motivo: ocultar contenido, rechazar o sacar una clínica siempre llevan motivo.
const pedido = ref<{ titulo: string; ayuda: string; accion: (motivo: string) => Promise<void> } | null>(null)
const motivo = ref('')
const enviando = ref(false)
function pedirMotivo(titulo: string, ayuda: string, accion: (m: string) => Promise<void>): void {
  motivo.value = ''
  pedido.value = { titulo, ayuda, accion }
}
async function confirmarMotivo(): Promise<void> {
  if (!pedido.value || motivo.value.trim().length < 3) return toast('Escribí el motivo', 'err')
  enviando.value = true
  await pedido.value.accion(motivo.value.trim())
  enviando.value = false
  pedido.value = null
}

async function resultado(r: { ok: boolean; error?: string }, ok: string): Promise<void> {
  if (!r.ok) return toast(r.error || 'No se pudo', 'err')
  toast(ok, 'ok')
  await cargar()
}

const aprobar = async (c: api.ClinicaPlataforma) => resultado(await api.decidirClinica(c.id, 'aprobar'), c.nombre + ' aparece en el directorio')
const rechazar = (c: api.ClinicaPlataforma) =>
  pedirMotivo('Rechazar ' + c.nombre, 'Queda registrado en la auditoría de la clínica.', async (m) => resultado(await api.decidirClinica(c.id, 'rechazar', m), 'Solicitud rechazada'))
const quitar = (c: api.ClinicaPlataforma) =>
  pedirMotivo('Sacar del directorio a ' + c.nombre, 'Deja de aparecer en el directorio y en la app. Su plataforma sigue funcionando.', async (m) =>
    resultado(await api.decidirClinica(c.id, 'quitar', m), 'Fuera del directorio')
  )
const ocultar = (tipo: 'publicacion' | 'opinion', id: string) =>
  pedirMotivo(tipo === 'publicacion' ? 'Ocultar publicación' : 'Ocultar opinión', 'Lo ve quien publicó. La clínica no la puede volver a publicar.', async (m) =>
    resultado(await api.moderar(tipo, id, true, m), 'Ocultada')
  )
const republicar = async (tipo: 'publicacion' | 'opinion', id: string) => resultado(await api.moderar(tipo, id, false), 'Publicada de nuevo')

onMounted(cargar)
</script>

<template>
  <div class="mod-head plat-cabecera">
    <div class="u-flex-1">
      <div class="plat-titulo">Plataforma RedMédica</div>
      <div class="u-fs-125 u-suave">Qué clínicas aparecen en el directorio y moderación de publicaciones y opiniones de toda la red.</div>
    </div>
    <button class="btn" :disabled="cargando" @click="cargar">Actualizar</button>
  </div>

  <div class="plat-cuerpo">
    <div class="adm-tabs u-mb-14">
      <button class="adm-tb" :class="{ active: tab === 'clinicas' }" @click="tab = 'clinicas'">Clínicas <span v-if="pendientes" class="ctab-count">{{ pendientes }}</span></button>
      <button class="adm-tb" :class="{ active: tab === 'publicaciones' }" @click="tab = 'publicaciones'">Publicaciones</button>
      <button class="adm-tb" :class="{ active: tab === 'opiniones' }" @click="tab = 'opiniones'">Opiniones <span v-if="denunciadas" class="ctab-count">{{ denunciadas }}</span></button>
      <button class="adm-tb" :class="{ active: tab === 'pagos' }" @click="tab = 'pagos'">Pagos <span v-if="pagosEsperando" class="ctab-count">{{ pagosEsperando }}</span></button>
      <button class="adm-tb" :class="{ active: tab === 'api' }" @click="tab = 'api'">API</button>
    </div>

    <div v-if="cargando" class="doc-empty">Cargando…</div>

    <PanelApiPlataforma v-else-if="tab === 'api'" :clinicas="clinicas" />
    <PanelPagosPlataforma v-else-if="tab === 'pagos'" @cuantos="pagosEsperando = $event" />

    <div v-else-if="tab === 'clinicas'" class="panel">
      <div class="panel-c u-scroll-x">
        <table class="audit-table plat-table">
          <thead>
            <tr><th>Clínica</th><th>País</th><th>Equipo</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="c in clinicas" :key="c.id">
              <td>
                <b>{{ c.nombre }}</b> <span v-if="c.demo" class="plat-chip">demo</span>
                <div class="plat-sub">{{ [c.ciudad, c.contacto, c.telefono].filter(Boolean).join(' · ') || '—' }} · desde {{ fmtDateTime(c.creada) }}</div>
              </td>
              <td>{{ c.pais || '—' }}</td>
              <td class="plat-sub">{{ c.profesionales }} profesional(es) · {{ c.usuarios }} usuario(s)</td>
              <td><span :style="{ color: estadoClinica(c).color, fontWeight: 600 }">{{ estadoClinica(c).texto }}</span></td>
              <td class="u-nowrap u-derecha">
                <button v-if="!c.en_directorio" class="btn btn-primary plat-accion" @click="aprobar(c)">Aprobar para el directorio</button>
                <button v-if="c.pendiente" class="btn btn-ghost plat-accion plat-accion-sep" @click="rechazar(c)">Rechazar</button>
                <button v-if="c.en_directorio" class="btn btn-ghost plat-accion" @click="quitar(c)">Sacar del directorio</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else-if="tab === 'publicaciones'">
      <div v-if="!publicaciones.length" class="doc-empty">No hay publicaciones.</div>
      <div v-for="p in publicaciones" :key="p.id" class="panel plat-item">
        <div class="panel-c">
          <div class="plat-fila-item">
            <div class="plat-item-cuerpo">
              <div><b>{{ p.titulo || 'Sin título' }}</b> <span class="plat-chip">{{ p.tipo === 'promocion' ? 'promoción' : 'nota' }}</span> <span class="plat-chip" :class="'st-' + p.estado">{{ p.estado }}</span></div>
              <div class="plat-sub">{{ p.autor }}{{ p.clinica && p.clinica !== p.autor ? ' · ' + p.clinica : '' }} · {{ fmtDateTime(p.fecha) }}</div>
              <div class="plat-texto">{{ p.texto }}</div>
              <div v-if="p.estado === 'oculta' && p.oculta_motivo" class="plat-motivo">Oculta{{ p.moderada_at ? ' por RedMédica' : '' }}: {{ p.oculta_motivo }}</div>
            </div>
            <button v-if="p.estado === 'publicada'" class="btn btn-ghost plat-accion" @click="ocultar('publicacion', p.id)">Ocultar</button>
            <button v-else-if="p.estado === 'oculta' && p.moderada_at" class="btn plat-accion" @click="republicar('publicacion', p.id)">Volver a publicar</button>
          </div>
        </div>
      </div>
    </div>

    <div v-else>
      <div v-if="!opiniones.length" class="doc-empty">No hay opiniones.</div>
      <div v-for="o in opiniones" :key="o.id" class="panel plat-item" :style="o.denunciada ? 'border-color: #f0b4ae' : ''">
        <div class="panel-c">
          <div class="plat-fila-item">
            <div class="plat-item-cuerpo">
              <div>
                <span class="plat-estrellas">{{ '★'.repeat(o.puntaje) }}<span class="plat-estrellas-vacias">{{ '★'.repeat(5 - o.puntaje) }}</span></span>
                <span v-if="o.denunciada" class="plat-chip plat-chip-denuncia">denunciada por la clínica</span>
                <span v-else class="plat-chip" :class="'st-' + o.estado">{{ o.estado }}</span>
              </div>
              <div class="plat-sub">{{ o.profesional || '—' }}{{ o.clinica ? ' · ' + o.clinica : '' }} · {{ fmtDateTime(o.fecha) }}</div>
              <div class="plat-texto">{{ o.texto || '(sin texto)' }}</div>
              <div v-if="o.respuesta" class="plat-sub u-mt-4">Respuesta: {{ o.respuesta }}</div>
              <div v-if="o.estado === 'oculta' && o.oculta_motivo" class="plat-motivo">Oculta: {{ o.oculta_motivo }}</div>
            </div>
            <button v-if="o.estado !== 'oculta'" class="btn btn-ghost plat-accion" @click="ocultar('opinion', o.id)">Ocultar</button>
            <button v-else class="btn plat-accion" @click="republicar('opinion', o.id)">Volver a publicar</button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <Modal :open="!!pedido" :title="pedido?.titulo || ''" @update:open="pedido = null">
    <div class="field"><label>Motivo</label><textarea v-model="motivo" rows="3" placeholder="Ej: promoción engañosa, datos personales de un paciente, lenguaje ofensivo…"></textarea></div>
    <div class="note note-info u-fs-12">{{ pedido?.ayuda }}</div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="pedido = null">Cancelar</button>
      <button class="btn btn-primary" :disabled="enviando" @click="confirmarMotivo">Confirmar</button>
    </template>
  </Modal>
</template>

<style scoped>
.plat-sub {
  font-size: 12px;
  color: var(--ink-soft);
}
.plat-chip {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  border-radius: 100px;
  padding: 1px 8px;
  margin-left: 4px;
  background: var(--surface-2);
  color: var(--ink-soft);
}
.plat-chip.st-publicada {
  background: #e3f5ea;
  color: #0b6b3a;
}
.plat-chip.st-oculta {
  background: #fde8e6;
  color: #a11;
}
.plat-item {
  margin-bottom: 10px;
}
.plat-texto {
  font-size: 13px;
  margin-top: 6px;
  white-space: pre-line;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.plat-motivo {
  font-size: 12px;
  color: #a11;
  margin-top: 6px;
}
.plat-table td {
  vertical-align: top;
}
.plat-cabecera{padding:14px 18px;display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--border);background:var(--surface)}
.plat-titulo{font-family:var(--font-display);font-size:17px;font-weight:600}
.plat-cuerpo{padding:14px 18px}
.plat-accion{padding:4px 10px}
.plat-accion-sep{margin-left:6px}
.plat-fila-item{display:flex;gap:10px;align-items:flex-start}
.plat-item-cuerpo{flex:1;min-width:0}
.plat-estrellas{color:#e5a500;letter-spacing:1px}
.plat-estrellas-vacias{color:var(--border-strong)}
/* misma especificidad que .plat-chip.st-* para ganarle al color base del chip */
.plat-chip.plat-chip-denuncia{background:#fde8e6;color:#a11}
</style>
