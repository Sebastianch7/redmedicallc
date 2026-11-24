<script setup lang="ts">
/**
 * Teléfono con su país: hay pacientes cuyo número principal es del
 * extranjero, así que el indicativo sale del país que se elige acá, no de
 * dónde está la clínica (ese es solo el valor inicial de un número nuevo).
 * Guarda "+57 3168642973". Los números viejos sin "+" se muestran como del país de
 * la clínica y se guardan con indicativo la próxima vez que se edite la ficha.
 */
import { ref, watch } from 'vue'
import { INDICATIVOS, prefijoTelefono, separarTelefono, unirTelefono } from '../core/pais'

const props = defineProps<{ modelValue: string; placeholder?: string }>()
const emit = defineEmits<{ 'update:modelValue': [valor: string] }>()

const prefijo = ref('')
const numero = ref('')

function leer(v: string): void {
  const s = separarTelefono(v, prefijoTelefono())
  prefijo.value = s.prefijo
  numero.value = s.numero
}
leer(props.modelValue)

watch(
  () => props.modelValue,
  (v) => {
    if (v !== unirTelefono(prefijo.value, numero.value)) leer(v)
  }
)

function emitir(): void {
  emit('update:modelValue', unirTelefono(prefijo.value, numero.value))
}
</script>

<template>
  <div class="campo-tel">
    <div class="ct-pais">
      <span class="ct-rot">País</span>
      <select v-model="prefijo" aria-label="País del teléfono" @change="emitir">
        <option v-for="i in INDICATIVOS" :key="i.pais" :value="i.prefijo">{{ i.pais }}</option>
      </select>
    </div>
    <div class="ct-num">
      <span class="ct-rot">Número</span>
      <div class="ct-caja">
        <span class="ct-pref">+{{ prefijo }}</span>
        <input v-model="numero" type="tel" :placeholder="placeholder || 'Número'" autocomplete="off" aria-label="Número de teléfono" @input="emitir" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.campo-tel {
  display: flex;
  gap: 8px;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}
.ct-pais {
  flex: 0 1 11em;
  min-width: 8em;
}
.ct-num {
  flex: 1 1 12em;
  min-width: 0;
}
.ct-rot {
  display: block;
  font-size: 11px;
  color: var(--ink-faint);
  margin-bottom: 3px;
}
.ct-pais select {
  width: 100%;
}
.ct-caja {
  display: flex;
  align-items: stretch;
}
.ct-pref {
  display: flex;
  align-items: center;
  padding: 0 9px;
  border: 1px solid var(--border-strong);
  border-right: none;
  border-radius: var(--radius-sm, 8px) 0 0 var(--radius-sm, 8px);
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 13px;
  white-space: nowrap;
}
.ct-caja input {
  flex: 1;
  min-width: 0;
  border-top-left-radius: 0;
  border-bottom-left-radius: 0;
}
</style>
