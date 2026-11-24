<script setup lang="ts">
/**
 * La hoja de cuenta: quién sos, en qué clínica estás parado y cómo salir.
 * Igual a `abrirCuenta()` de portal.html:1317-1355 — cerrar sesión estaba
 * suelto arriba a la derecha, donde se toca sin querer.
 */
import { computed } from 'vue'
import { useEstadoPortal, ir } from '../core/estado'
import { useHojaCuenta } from '../core/useHojaCuenta'
import { useArranque } from '../core/useArranque'
import { iniciales } from '../core/iniciales'
import { useDescarga } from '../core/useDescarga'
import AccesoFila from './AccesoFila.vue'

const VERSION_APP = 'v1.0'
const { datos, clinicas, inicio } = useEstadoPortal()
const { abierta, cerrar } = useHojaCuenta()
const { salir } = useArranque()
const { abrir: abrirDescarga } = useDescarga()

const paciente = computed(() => datos.value?.paciente)
const activas = computed(() => clinicas.value.filter((c) => c.estado === 'activo'))
const pendientes = computed(() => inicio.value?.solicitudes_pendientes || 0)
const planActivo = computed(() => Boolean(inicio.value?.plan_vigente))

function irYCerrar(s: Parameters<typeof ir>[0]): void {
  cerrar()
  ir(s)
}

function descargarYCerrar(): void {
  cerrar()
  abrirDescarga('antecedentes')
}
</script>

<template>
  <div v-if="abierta" class="hoja-fondo" @click.self="cerrar">
    <div class="hoja-caja">
      <div class="hoja-asa"></div>
      <div class="hoja-cab">
        <div class="av-med hoja-av">{{ iniciales(paciente?.nombre) }}</div>
        <div class="crece">
          <div class="fw7">{{ paciente?.nombre || 'Mi cuenta' }}</div>
          <div class="fs-78 t-tenue">{{ paciente?.documento || '' }}</div>
        </div>
      </div>
      <div class="acc-lista mb-85">
        <AccesoFila
          icono="salud-y-atencion/clinica"
          titulo="Mis clínicas"
          :sub="`${activas.length} ${activas.length === 1 ? 'autorizada' : 'autorizadas'}`"
          @click="irYCerrar('clinicas')"
        />
        <AccesoFila
          icono="red-y-conexion/chat"
          titulo="Membresía"
          :sub="planActivo ? 'Activa' : 'Chateá con los médicos de la red'"
          @click="irYCerrar('membresia')"
        />
        <AccesoFila
          icono="estados-del-sistema/pendiente"
          titulo="Mis solicitudes"
          :sub="pendientes ? `${pendientes} esperando respuesta` : 'Controles, seguimientos, historial'"
          :cuantos="pendientes || undefined"
          @click="irYCerrar('solicitudes')"
        />
                <AccesoFila icono="plataforma-y-experiencia/seguridad" titulo="Privacidad y permisos" sub="Quién puede ver tu historia" @click="irYCerrar('permisos')" />
        <AccesoFila icono="plataforma-y-experiencia/descarga" titulo="Descargar mi información" sub="Elegí qué y de qué clínica" @click="descargarYCerrar" />
      </div>
      <button class="btn btn-fant btn-full" @click="cerrar(); salir()">Cerrar sesión</button>
      <div class="hoja-ver">RedMédica {{ VERSION_APP }}</div>
    </div>
  </div>
</template>

<style scoped>
.hoja-fondo{position:fixed;inset:0;background:rgba(22,26,23,.5);z-index:60;display:flex;align-items:flex-end;justify-content:center}
.hoja-caja{background:var(--fondo);border-radius:20px 20px 0 0;width:100%;max-width:560px;padding:1.2rem 1.1rem calc(env(safe-area-inset-bottom) + 1.2rem)}
.hoja-asa{width:38px;height:4px;border-radius:2px;background:var(--linea);margin:0 auto .9rem}
.hoja-cab{display:flex;gap:.8rem;align-items:center;margin-bottom:1rem}
.hoja-av{width:48px;height:48px;flex:0 0 48px}
.hoja-ver{text-align:center;font-size:.72rem;color:var(--gris-2);margin-top:.8rem}
/* Escritorio: deja de ser una hoja que sube desde abajo y pasa a ser un modal centrado. */
@media(min-width:1024px){
  .hoja-fondo{align-items:center;padding:1.5rem}
  .hoja-caja{max-width:440px;border-radius:var(--radius-lg);padding:1.4rem 1.3rem;box-shadow:var(--shadow)}
  .hoja-asa{display:none}
}
</style>
