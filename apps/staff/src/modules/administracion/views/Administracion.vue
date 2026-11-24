<script setup lang="ts">
/**
 * "Panel de dirección" — igual al `view-administracion` de index.html:1606-1665.
 * T4.adm.1 cubrió el *shell* completo (riel de 21 pestañas gateado por
 * `ADM_TABS`/rol, filtro de fecha con atajos) y "Inicio"; T4.adm.2 sumó
 * "Lista de precios"/"Farmacia"/"Inventario"; T4.adm.3 sumó "Finanzas"
 * (`PanelFinanzas.vue`, con "Registrar movimiento" y conversión USD/VES),
 * "Diario" (`PanelDiario.vue`, siempre hoy) y "Adónde paga el paciente"
 * (`ModalCuentasCobro.vue`); T4.adm.4 sumó "Pagos por verificar"
 * (`ModalPagos.vue`, montado en `App.vue` porque también lo abre la
 * campanita del topbar); T4.adm.5 sumó "Accesos al portal" (`PanelPortal.vue`
 * — "dos firmas": acuerdo institucional + consentimiento del paciente, con
 * su badge de pendientes en el riel); T4.adm.6 suma "¿Listos para atender?"
 * (`PanelListo.vue`, checklist automático vía RPC `clinica_lista`). La Fase 5
 * (SPRINT.md, 2026-10-05) completó el resto: auditoría, cuentas médicas,
 * suspensiones/pacientes/crecimiento (`PanelAnalitica.vue`), marketing (sin
 * las cifras inventadas del original), KPIs, metas, confirmar, rendimiento de
 * agenda y el botón "Respaldo" (`useRespaldo.ts`). "Crear usuario" lleva al
 * módulo Usuarios y permisos.
 *
 * "Avisos de WhatsApp" (`PanelAvisos.vue`) es la única pestaña que NO es de
 * los 21 del original — funcionalidad nueva (ver `PLAN_WHATSAPP_META.md`
 * §8), agregada al final del riel para no correr el orden de las que sí son
 * espejo del legacy.
 */
import { onMounted } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { useModuloShell } from '../../../core/moduloShell'
import { useRespaldo } from '../composables/useRespaldo'
import { ADM_TAB_DEFS } from '../constants'
import { useAdministracion } from '../composables/useAdministracion'
import { useCuentasCobro } from '../composables/useCuentasCobro'
import { usePagos } from '../composables/usePagos'
import { usePortalAccesos } from '../composables/usePortalAccesos'
import PanelInicio from '../components/PanelInicio.vue'
import PanelPrecios from '../components/PanelPrecios.vue'
import PanelFarmacia from '../components/PanelFarmacia.vue'
import PanelInventario from '../components/PanelInventario.vue'
import PanelFinanzas from '../components/PanelFinanzas.vue'
import PanelDiario from '../components/PanelDiario.vue'
import PanelPortal from '../components/PanelPortal.vue'
import PanelListo from '../components/PanelListo.vue'
import PanelAvisos from '../components/PanelAvisos.vue'
import PanelEstadistica from '../components/PanelEstadistica.vue'
import PanelRangos from '../components/PanelRangos.vue'
import PanelAuditoria from '../components/PanelAuditoria.vue'
import PanelCuentas from '../components/PanelCuentas.vue'
import PanelAnalitica from '../components/PanelAnalitica.vue'
import PanelMarketing from '../components/PanelMarketing.vue'
import PanelKpis from '../components/PanelKpis.vue'
import PanelMetas from '../components/PanelMetas.vue'
import PanelConfirmar from '../components/PanelConfirmar.vue'
import PanelRendimiento from '../components/PanelRendimiento.vue'
import ModalCuentasCobro from '../components/ModalCuentasCobro.vue'
import type { AdmTabId } from '../types'
import NotaDev from '../../../components/NotaDev.vue'

const { mostrarModulo } = useModuloShell()
const { generando: generandoRespaldo, generar: generarRespaldo } = useRespaldo()

async function onRespaldo(): Promise<void> {
  const r = await generarRespaldo()
  toast(r.mensaje, r.ok && !r.parcial ? 'ok' : 'err')
}
const { tabActiva, desde, hasta, datosInicio, cargando, tabsPermitidas, inicializarRangoPorDefecto, asegurarTabValida, cargar, cambiarTab, rangoRapido } = useAdministracion()
const { abrir: abrirCuentasCobro } = useCuentasCobro()
const { abrir: abrirPagos } = usePagos()
const { badgePendientes: badgePortal } = usePortalAccesos()
const { toast } = useNotify()


function esVisible(id: AdmTabId): boolean {
  const permitidas = tabsPermitidas()
  return permitidas === null || permitidas.includes(id)
}

function onTab(t: (typeof ADM_TAB_DEFS)[number]): void {
  if (t.id === 'cobros') {
    void abrirCuentasCobro()
    return
  }
  // "Crear usuario" (`loadAdminUsuarios()`, index.html:9986) vive ahora en su propio módulo, Usuarios y permisos.
  if (t.id === 'usuarios') {
    mostrarModulo('usuarios')
    return
  }
  if (t.id === 'pagos') {
    abrirPagos()
    return
  }
  cambiarTab(t.id)
}

onMounted(() => {
  inicializarRangoPorDefecto()
  asegurarTabValida()
  if (tabActiva.value === 'inicio') void cargar()
})
</script>

<template>
  <div class="adm-raiz">
    <div class="toolbar">
      <div class="adm-titulo">Panel de dirección</div>
      <div class="spacer"></div>
      <button class="btn-quick" @click="rangoRapido('mes')">Mes actual</button>
      <button class="btn-quick" @click="rangoRapido('mesant')">Mes anterior</button>
      <button class="btn-quick" @click="rangoRapido(30)">30d</button>
      <button class="btn-quick" @click="rangoRapido(90)">90d</button>
      <input v-model="desde" type="date" class="adm-fecha" />
      <input v-model="hasta" type="date" class="adm-fecha" />
      <button class="btn btn-primary" @click="cargar">Aplicar</button>
      <button class="btn" title="Descargar una copia completa de la base" :disabled="generandoRespaldo" @click="onRespaldo"><Icon name="descargar" :size="18" /> {{ generandoRespaldo ? 'Preparando respaldo…' : 'Respaldo' }}</button>
    </div>
    <div class="adm-layout">
      <div class="adm-sidebar">
        <button v-for="t in ADM_TAB_DEFS" v-show="esVisible(t.id)" :key="t.id" class="adm-tb" :class="{ active: tabActiva === t.id && !t.modal }" @click="onTab(t)">
          <Icon :name="t.icon" :size="18" /> {{ t.label }}
          <span v-if="t.id === 'portal' && badgePortal > 0" class="adm-badge">{{ badgePortal }}</span>
        </button>
      </div>
      <div class="adm-content er-table-wrap">
        <PanelInicio v-if="tabActiva === 'inicio'" :datos="datosInicio" :cargando="cargando" />
        <PanelPrecios v-else-if="tabActiva === 'precios'" />
        <PanelFarmacia v-else-if="tabActiva === 'farmacia'" />
        <PanelInventario v-else-if="tabActiva === 'inventario'" />
        <PanelFinanzas v-else-if="tabActiva === 'finanzas'" />
        <PanelDiario v-else-if="tabActiva === 'diario'" />
        <PanelPortal v-else-if="tabActiva === 'portal'" />
        <PanelListo v-else-if="tabActiva === 'listo'" />
        <PanelAvisos v-else-if="tabActiva === 'avisos'" />
        <PanelEstadistica v-else-if="tabActiva === 'estadistica'" />
        <PanelRangos v-else-if="tabActiva === 'rangos'" />
        <PanelAuditoria v-else-if="tabActiva === 'auditoria'" />
        <PanelCuentas v-else-if="tabActiva === 'cuentas'" />
        <PanelAnalitica v-else-if="tabActiva === 'suspensiones' || tabActiva === 'pacientes' || tabActiva === 'crecer'" :key="tabActiva" :vista="tabActiva" />
        <PanelMarketing v-else-if="tabActiva === 'marketing'" />
        <PanelKpis v-else-if="tabActiva === 'kpis'" />
        <PanelMetas v-else-if="tabActiva === 'metas'" />
        <PanelConfirmar v-else-if="tabActiva === 'confirmar'" />
        <PanelRendimiento v-else-if="tabActiva === 'rendimiento'" />
        <div v-else class="admp">
          <div class="doc-empty adm-vacio">Esta sección no está disponible.<NotaDev>Pestaña de Administración sin migrar.</NotaDev></div>
        </div>
      </div>
    </div>
  </div>

  <ModalCuentasCobro />
</template>

<style scoped>
.adm-raiz{flex:1;min-height:0;display:flex;flex-direction:column}
.adm-titulo{font-family:var(--font-display);font-weight:600;font-size:15px}
.adm-fecha{padding:8px 10px;border:1px solid var(--border-strong);border-radius:var(--radius-sm)}
.adm-vacio{padding:40px 0;text-align:center}
</style>
