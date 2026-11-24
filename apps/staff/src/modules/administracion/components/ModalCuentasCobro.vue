<script setup lang="ts">
/** "Adónde paga el paciente" — igual a `openCuentasCobro()` de index.html:8954-9048. */
import { computed } from 'vue'
import { Modal } from '@redmedica/ui-kit'
import { CAMPOS_COBRO, PAGO_METODO } from '../constants'
import { useCuentasCobro } from '../composables/useCuentasCobro'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { modalAbierto, lista, cargando, metodo, moneda, campos, notas, error, guardando, cerrar, cambiarMetodo, guardar, alternar } = useCuentasCobro()

const camposMetodo = computed(() => CAMPOS_COBRO[metodo.value] || [])
</script>

<template>
  <Modal :open="modalAbierto" title="Adónde paga el paciente" size="lg" @update:open="cerrar">
    <NotaAyuda>Estos datos se le muestran al paciente cuando va a pagar una teleconsulta. Cargá solo las cuentas que realmente vas a revisar: cada pago hay que verificarlo a mano contra el movimiento en tu cuenta.</NotaAyuda>

    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!lista.length" class="doc-empty">Todavía no cargaste ninguna cuenta. El paciente no tiene adónde pagar.</div>
    <div v-else>
      <div v-for="c in lista" :key="c.id" class="note-entry cc-cuenta">
        <div class="cc-datos">
          <b>{{ PAGO_METODO[c.metodo] || c.metodo }}</b>
          <span class="u-tenue u-fs-12"> · {{ c.moneda }}</span>
          <span v-if="!c.activa" class="u-tenue u-fs-12"> · desactivada</span>
          <div class="cc-detalle">{{ Object.values(c.datos || {}).join(' · ') }}</div>
        </div>
        <button class="btn cc-btn" @click="alternar(c.id, !c.activa)">{{ c.activa ? 'Desactivar' : 'Activar' }}</button>
      </div>
    </div>

    <div class="section-label cc-seccion">Agregar una cuenta</div>
    <div class="row-2">
      <div class="field">
        <label>Método</label>
        <select :value="metodo" @change="cambiarMetodo(($event.target as HTMLSelectElement).value as 'pago_movil' | 'zelle' | 'binance')">
          <option value="pago_movil">Pago Móvil</option>
          <option value="zelle">Zelle</option>
          <option value="binance">Binance</option>
        </select>
      </div>
      <div class="field">
        <label>Moneda</label>
        <select v-model="moneda">
          <option value="VES">Bolívares</option>
          <option value="USD">Dólares</option>
        </select>
      </div>
    </div>
    <div v-for="[k, label, ph] in camposMetodo" :key="k" class="field">
      <label>{{ label }}</label>
      <input v-model="campos[k]" :placeholder="ph" autocomplete="off" />
    </div>
    <div class="field"><label>Aclaración para el paciente (opcional)</label><input v-model="notas" placeholder="Ej.: poné tu cédula en el concepto" /></div>
    <div v-if="error" class="note note-err">{{ error }}</div>
    <button class="btn btn-primary" :disabled="guardando" @click="guardar">Agregar cuenta</button>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn" @click="cerrar">Cerrar</button>
    </template>
  </Modal>
</template>

<style scoped>
.cc-cuenta{display:flex;align-items:flex-start;gap:12px}
.cc-datos{flex:1;min-width:0}
.cc-detalle{font-size:12.5px;color:var(--ink-soft);margin-top:2px}
.cc-btn{padding:5px 10px;font-size:12px;flex:none}
.cc-seccion{margin-top:20px}
</style>
