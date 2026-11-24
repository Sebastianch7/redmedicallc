<script setup lang="ts">
/** "Registrar movimiento de caja" — igual a `openCajaAdd()` de index.html:10629-10658. */
import { onMounted } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useCaja } from '../composables/useCaja'

const { pacientes, cargarPacientes } = usePacientes()
const { professionals, cargarProfesionales } = useProfesionales()
const { modalAbierto, form, equivalente, cerrar, guardar } = useCaja()
const { toast } = useNotify()

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (!r.ok) {
    toast(r.error || 'Error', 'err')
    return
  }
  toast('Movimiento registrado', 'ok')
}

onMounted(() => {
  void cargarPacientes()
  void cargarProfesionales()
})
</script>

<template>
  <Modal :open="modalAbierto" title="Registrar movimiento de caja" @update:open="cerrar">
    <div class="row-2">
      <div class="field">
        <label>Tipo</label>
        <select v-model="form.kind">
          <option value="ingreso">Ingreso</option>
          <option value="egreso">Egreso</option>
        </select>
      </div>
      <div class="field">
        <label>Forma de pago</label>
        <select v-model="form.method">
          <option value="efectivo">Efectivo</option>
          <option value="transferencia">Transferencia</option>
          <option value="pago_movil">Pago móvil</option>
          <option value="tarjeta">Tarjeta / punto</option>
          <option value="divisas">Divisas (USD)</option>
          <option value="zelle">Zelle</option>
          <option value="otro">Otro</option>
        </select>
      </div>
    </div>
    <div class="row-2">
      <div class="field">
        <label>Moneda</label>
        <select v-model="form.currency">
          <option value="USD">Dólares (USD)</option>
          <option value="VES">Bolívares (Bs)</option>
        </select>
      </div>
      <div class="field"><label>Monto</label><input v-model="form.amount" inputmode="decimal" placeholder="0.00" /></div>
    </div>
    <div class="field"><label>Tasa del día (Bs por USD)</label><input v-model="form.rate" inputmode="decimal" placeholder="Ej: 40.00" /></div>
    <div class="mcaja-equiv">{{ equivalente }}</div>
    <div class="field"><label>Concepto</label><input v-model="form.concept" placeholder="Ej: Consulta, insumos, sueldo…" /></div>
    <div class="field"><label>Categoría</label><input v-model="form.category" placeholder="Ej: Consultas, Exámenes, Insumos, Sueldos" /></div>
    <div class="field"><label>Fecha</label><input v-model="form.date" type="date" /></div>
    <div class="row-2">
      <div class="field">
        <label>Paciente (opcional)</label>
        <select v-model="form.patientId">
          <option value="">— (opcional) —</option>
          <option v-for="p in pacientes" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <div class="field">
        <label>Profesional (opcional)</label>
        <select v-model="form.professionalId">
          <option value="">— (opcional) —</option>
          <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>

<style scoped>
.mcaja-equiv{font-size:13px;color:var(--primary-dark);font-weight:600;margin:-4px 0 10px;min-height:16px}
</style>
