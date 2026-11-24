<script setup lang="ts">
/**
 * Control de exámenes: llegó un resultado que un médico pidió, y el
 * paciente decide cómo se revisa — por chat o volviendo a la consulta. Se
 * elige una sola vez. Igual a `bloqueControles()`/`elegirControl()` de
 * portal.html:1077-1118.
 */
import { computed, reactive } from 'vue'
import { fecha } from '@redmedica/date-utils'
import { ir, useEstadoPortal, type Control } from '../../../core/estado'
import { useInicio } from '../composables/useInicio'

const { controles } = useEstadoPortal()
const { elegirControl } = useInicio()

const disponibles = computed(() => controles.value.filter((c) => c.estado === 'disponible'))

const estadoLocal = reactive<Record<string, { pendiente: boolean; resultado?: { ok: boolean; texto: string } }>>({})

function nombresDe(c: Control): string[] {
  return (c.examenes || []).map((e) => e.nombre).filter((n): n is string => Boolean(n))
}

function listaExamenes(c: Control): string {
  const nombres = nombresDe(c)
  if (!nombres.length) return 'Tus resultados'
  return nombres.slice(0, 3).join(', ') + (nombres.length > 3 ? ` y ${nombres.length - 3} más` : '')
}

async function elegir(c: Control, modalidad: 'chat' | 'presencial'): Promise<void> {
  estadoLocal[c.id] = { pendiente: true }
  const r = await elegirControl(c.id, modalidad)
  estadoLocal[c.id] = { pendiente: false, resultado: r }
  if (r.ok && modalidad === 'chat') setTimeout(() => ir('chat'), 900)
}
</script>

<template>
  <div v-for="c in disponibles" :key="c.id" class="decidir">
    <template v-if="!estadoLocal[c.id]?.resultado">
      <h4>Llegó {{ listaExamenes(c) }}</h4>
      <p>
        {{ c.medico || 'Tu médico' }} pidió {{ nombresDe(c).length > 1 ? 'estos exámenes' : 'este examen' }}
        <template v-if="c.pedido_el"> el {{ fecha(c.pedido_el) }}</template>
        en {{ c.clinica || 'la clínica' }}. Elegí cómo lo revisan juntos.
      </p>
      <div class="par">
        <button class="btn" :disabled="estadoLocal[c.id]?.pendiente" @click="elegir(c, 'chat')">Por chat</button>
        <button class="btn btn-sec" :disabled="estadoLocal[c.id]?.pendiente" @click="elegir(c, 'presencial')">Ir presencial</button>
      </div>
    </template>
    <div v-else class="aviso m-0" :class="estadoLocal[c.id]!.resultado!.ok ? 'ok' : 'err'">
      {{ estadoLocal[c.id]!.resultado!.texto }}
    </div>
  </div>
</template>
