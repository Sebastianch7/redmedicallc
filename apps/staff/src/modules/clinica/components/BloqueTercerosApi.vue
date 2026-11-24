<script setup lang="ts">
/**
 * Qué sistemas externos (API v1) pueden reservar en la agenda de esta clínica
 * — PLAN_API_TERCEROS.md §3.2. Las claves las da y revoca RedMédica; la
 * clínica decide por profesional con "Permitir reservas desde sistemas
 * externos" en su perfil público.
 */
import { ref, watch } from 'vue'
import { sb } from '../../../core/supabase'

const props = defineProps<{ abierta: boolean }>()
const terceros = ref<{ nombre: string; entorno: string; permisos: string[]; reservas: number }[]>([])

watch(
  () => props.abierta,
  async (v) => {
    if (!v) return
    const { data } = await sb.rpc('api_clientes_de_mi_clinica')
    terceros.value = (data as unknown as typeof terceros.value | null) || []
  },
  { immediate: true },
)
</script>

<template>
  <template v-if="terceros.length">
    <div class="section-label u-mt-14">Sistemas externos que reservan en tu agenda</div>
    <div class="note note-info">
      <div v-for="t in terceros" :key="t.nombre">
        <b>{{ t.nombre }}</b>{{ t.entorno === 'prueba' ? ' (prueba)' : '' }} · {{ t.permisos.includes('reservar') ? 'puede reservar' : 'solo consulta' }} · {{ t.reservas }} reservas
      </div>
      Para que un profesional no reciba reservas externas, apagá "Permitir reservas desde sistemas externos" en su perfil. Para quitarle el acceso a un sistema, escribile a RedMédica.
    </div>
  </template>
</template>
