<script setup lang="ts">
/** Una fila de `Permisos.vue` — separada solo para no recalcular `resolverAccesoConsentimiento()` en cada interpolación del template. */
import { computed } from 'vue'
import { fecha } from '@redmedica/date-utils'
import { resolverAccesoConsentimiento, type ConsentimientoInstitucion } from '@redmedica/domain-consentimiento'

const props = defineProps<{ p: ConsentimientoInstitucion }>()
defineEmits<{ retirar: [link: string, clinica: string] }>()

/** Igual a `P_ALCANCE`/`P_MEDIO` de portal.html:1600-1603. */
const P_ALCANCE: Record<string, string> = {
  historia_y_examenes: 'Historia clínica y exámenes',
  solo_examenes: 'Solo exámenes',
  solo_identificacion: 'Solo identificación',
}
const P_MEDIO: Record<string, string> = {
  papel_firmado: 'papel firmado',
  firma_electronica: 'firma electrónica',
  firma_en_pantalla: 'firmado en pantalla',
}

const acceso = computed(() => resolverAccesoConsentimiento(props.p))
</script>

<template>
  <div class="card">
    <div class="item permiso-item">
      <div class="cab">
        <strong>{{ p.clinica }}</strong>
        <span class="et2" :class="{ ok: acceso.estado === 'autorizado', esp: acceso.estado === 'falta_firma' || acceso.estado === 'esperando' }">
          {{ acceso.etiqueta }}
        </span>
        <span class="fecha">{{ p.ciudad || '' }}</span>
      </div>
      <p v-if="p.firmado">
        Firmaste el {{ fecha(p.fecha_firma) }} — {{ P_ALCANCE[p.alcance || ''] || p.alcance }}
        <span class="permiso-medio">({{ P_MEDIO[p.medio || ''] || p.medio || '' }}, {{ p.version || '' }})</span>
      </p>
      <p v-else-if="!p.institucion_habilitada">
        Esta institución todavía no tiene acuerdo vigente con RedMédica. Nada de lo suyo se muestra acá.
      </p>
      <p v-else>
        Pedí el formulario de consentimiento en el mostrador de esta institución. Sin esa firma no pueden mostrarte tu
        información por la app.
      </p>
      <button v-if="acceso.puedeRetirar" class="btn btn-fant btn-sm permiso-retirar" @click="$emit('retirar', p.link, p.clinica)">
        Retirar mi permiso a esta institución
      </button>
    </div>
  </div>
</template>

<style scoped>
.permiso-item{border:0;padding:0}
.permiso-medio{opacity:.7}
.permiso-retirar{margin-top:.6rem;color:var(--rojo)}
</style>
