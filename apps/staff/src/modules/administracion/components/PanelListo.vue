<script setup lang="ts">
/**
 * "¿Listos para atender?" — igual al bloque `admp-listo` de `loadListo()`
 * (index.html:9349-9412): checklist automático de lo que el sistema puede
 * comprobar solo, separado en críticos (bloquean), menores (conviene
 * cerrar) y ya resueltos.
 */
import { nextTick, onMounted } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { useClinicaLista } from '../composables/useClinicaLista'
import { useAdministracion } from '../composables/useAdministracion'
import { useRespaldo } from '../composables/useRespaldo'
import { useModuloShell } from '../../../core/moduloShell'
import { useClinica } from '../../clinica/composables/useClinica'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useHorarios } from '../../agenda/composables/useHorarios'
import type { PuntoClinicaLista } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { resultado, cargando, clasificacion, cargar } = useClinicaLista()
const { cambiarTab } = useAdministracion()
const { generar: generarRespaldo } = useRespaldo()
const { mostrarModulo } = useModuloShell()
const { abrir: abrirClinica } = useClinica()
const { abrir: abrirProfesionales } = useProfesionales()
const { abrir: abrirHorarios } = useHorarios()
const { toast } = useNotify()

/**
 * Botón "Resolver" de cada punto: lleva a donde se arregla en esta versión.
 * Se busca por el título (sin tildes: `clinica_lista()` los devuelve así),
 * porque el texto "Se resuelve en" de la base describe el sistema anterior.
 */
const ACCIONES: Array<{ titulo: string; texto: string; ir: () => void | Promise<void> }> = [
  { titulo: 'acuerdo de tratamiento', texto: 'Ir a Accesos al portal', ir: () => cambiarTab('portal') },
  { titulo: 'consentimiento firmado', texto: 'Ir a Accesos al portal', ir: () => cambiarTab('portal') },
  {
    titulo: 'respaldo descargado',
    texto: 'Descargar respaldo ahora',
    ir: async () => {
      const r = await generarRespaldo()
      toast(r.mensaje, r.ok ? 'ok' : 'err')
      if (r.ok) void cargar()
    },
  },
  { titulo: 'lista de precios', texto: 'Ir a Lista de precios', ir: () => cambiarTab('precios') },
  { titulo: 'nada cobrandose en cero', texto: 'Ir a Lista de precios', ir: () => cambiarTab('precios') },
  {
    titulo: 'horario de atencion',
    texto: 'Cargar horarios',
    ir: async () => {
      mostrarModulo('agenda')
      await nextTick()
      abrirHorarios()
    },
  },
  { titulo: 'profesionales cargados', texto: 'Abrir Profesionales', ir: () => abrirProfesionales() },
  { titulo: 'usuarios del personal', texto: 'Ir a Usuarios y permisos', ir: () => mostrarModulo('usuarios') },
  { titulo: 'inventario de farmacia', texto: 'Ir a Inventario', ir: () => cambiarTab('inventario') },
  { titulo: 'clave de jefatura', texto: 'Abrir Datos de la clínica', ir: () => abrirClinica() },
  { titulo: 'avisos por whatsapp', texto: 'Ir a Avisos de WhatsApp', ir: () => cambiarTab('avisos') },
]

function sinTildes(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function accion(p: PuntoClinicaLista) {
  const t = sinTildes(p.titulo)
  return ACCIONES.find((a) => t.includes(a.titulo)) || null
}

function icono(p: PuntoClinicaLista): string {
  return p.listo ? '✅' : p.critico ? '⛔' : '⚠️'
}

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Revisando…</div>
  <div v-else-if="!resultado?.ok" class="doc-empty">{{ resultado?.error || 'No se pudo revisar.' }}</div>
  <template v-else-if="clasificacion">
    <div :style="{ border: `1px solid ${clasificacion.semaforo.borde}`, background: clasificacion.semaforo.bg, borderRadius: '12px', padding: '18px 20px', marginBottom: '18px' }">
      <div :style="{ fontSize: '24px', fontWeight: 800, color: clasificacion.semaforo.c, fontFamily: 'var(--font-display)' }">{{ clasificacion.semaforo.t }}</div>
      <div :style="{ color: clasificacion.semaforo.c, marginTop: '4px', fontSize: '13.5px' }">{{ clasificacion.semaforo.d }}</div>
      <div class="u-mt-10 u-fs-125 u-suave">{{ clasificacion.listos.length }} de {{ resultado.puntos.length }} puntos en orden</div>
    </div>

    <NotaAyuda class="listo-nota">
      Este chequeo mira lo que el sistema puede comprobar solo. <b>No reemplaza</b> lo que vive fuera del sistema y también hace falta: los contratos firmados por un abogado, la revisión del vademécum por un farmacólogo, el plan de contingencia impreso y la rutina de respaldo.
    </NotaAyuda>

    <div v-if="clasificacion.faltanCriticos.length" class="card u-mb-14">
      <div class="card-c u-p-0">
        <div class="listo-cab listo-cab-rojo">Bloquea la atención · {{ clasificacion.faltanCriticos.length }}</div>
        <div v-for="(p, i) in clasificacion.faltanCriticos" :key="i" class="listo-fila">
          <div class="listo-ico">{{ icono(p) }}</div>
          <div class="u-flex-1">
            <div class="u-fw7 u-fs-135">{{ p.titulo }} <span v-if="!p.listo && p.critico" class="listo-bloquea">BLOQUEA</span></div>
            <div class="listo-det">{{ p.detalle }}</div>
            <button v-if="accion(p)" class="btn listo-btn" @click="accion(p)!.ir()">{{ accion(p)!.texto }} ›</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="clasificacion.faltanMenores.length" class="card u-mb-14">
      <div class="card-c u-p-0">
        <div class="listo-cab listo-cab-ambar">Conviene resolver · {{ clasificacion.faltanMenores.length }}</div>
        <div v-for="(p, i) in clasificacion.faltanMenores" :key="i" class="listo-fila">
          <div class="listo-ico">{{ icono(p) }}</div>
          <div class="u-flex-1">
            <div class="u-fw7 u-fs-135">{{ p.titulo }}</div>
            <div class="listo-det">{{ p.detalle }}</div>
            <button v-if="accion(p)" class="btn listo-btn" @click="accion(p)!.ir()">{{ accion(p)!.texto }} ›</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="clasificacion.listos.length" class="card">
      <div class="card-c u-p-0">
        <div class="listo-cab listo-cab-verde">En orden · {{ clasificacion.listos.length }}</div>
        <div v-for="(p, i) in clasificacion.listos" :key="i" class="listo-fila">
          <div class="listo-ico">{{ icono(p) }}</div>
          <div class="u-flex-1">
            <div class="u-fw7 u-fs-135">{{ p.titulo }}</div>
            <div class="listo-det">{{ p.detalle }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="listo-pie">
      <button class="btn btn-ghost" @click="cargar"><Icon name="refrescar" :size="16" /> Volver a revisar</button>
    </div>
  </template>
</template>

<style scoped>
.listo-nota{margin-bottom:16px}
.listo-cab{padding:11px 14px;font-weight:700;font-family:var(--font-display)}
.listo-cab-rojo{background:#fde8e6;color:#a11}
.listo-cab-ambar{background:#fff4d6;color:#8a5300}
.listo-cab-verde{background:#e3f5ea;color:#0b6b3a}
.listo-fila{display:flex;gap:12px;padding:12px 14px;border-bottom:1px solid var(--border, #eee)}
.listo-ico{font-size:19px;line-height:1.2}
.listo-bloquea{color:#b0413e;font-size:11px;font-weight:700;margin-left:6px}
.listo-det{font-size:12.5px;color:var(--ink-soft);margin-top:2px}
.listo-btn{margin-top:7px;padding:4px 11px;font-size:12.5px}
.listo-pie{margin-top:16px}
</style>
