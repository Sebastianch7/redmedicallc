<script setup lang="ts">
/** Igual a `abrirHorarios()`/`cargarHorarioDe()`/`guardarHorario()`/`agregarBloqueo()`/`quitarBloqueo()` de index.html:3300-3411. */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useHorarios } from '../composables/useHorarios'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { abierta, profId, filas, guardando, error, bloqueosDelProf, nuevoBloqueo, BLOQ_TIPO, DOW_NOMBRE, cerrar, seleccionarProf, guardar, agregarBloqueo, quitarBloqueo } = useHorarios()
const { professionals } = useProfesionales()
const { toast } = useNotify()

async function onGuardar(): Promise<void> {
  const cantidad = filas.value.filter((f) => f.on).length
  const ok = await guardar()
  if (ok) toast(cantidad ? `Horario guardado — ${cantidad} día(s)` : 'Horario borrado', 'ok')
  else if (error.value) toast(error.value, 'err')
}

async function onAgregarBloqueo(): Promise<void> {
  const r = await agregarBloqueo()
  if (!r.ok) {
    toast(r.error || 'No se pudo', 'err')
    return
  }
  toast(r.aviso || 'Bloqueo agregado', 'ok')
  if (r.aviso) alert(r.aviso)
}

async function onQuitarBloqueo(id: string): Promise<void> {
  const r = await quitarBloqueo(id)
  if (r.ok) toast('Bloqueo quitado', 'ok')
  else if (r.error) toast(r.error, 'err')
}
</script>

<template>
  <Modal :open="abierta" size="xl" title="Horarios y bloqueos" @update:open="cerrar">
    <NotaAyuda>
      El <b>horario de atención</b> pinta la agenda: lo que queda afuera se ve gris y nadie agenda ahí por error. Los <b>bloqueos</b> tapan un rango puntual — vacaciones, una reunión, un
      feriado — y el sistema no deja poner citas adentro.
    </NotaAyuda>

    <div class="field">
      <label>Profesional</label>
      <select :value="profId" @change="seleccionarProf(($event.target as HTMLSelectElement).value)">
        <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
    </div>

    <div v-if="error" class="note note-err">{{ error }}</div>

    <table class="hor-tabla">
      <tbody>
        <tr v-for="f in filas" :key="f.dow">
          <td class="hor-col-dia">
            <label class="hor-dia"><input v-model="f.on" type="checkbox" /> {{ DOW_NOMBRE[f.dow] }}</label>
          </td>
          <td><input v-model="f.desde" type="time" class="hor-hora" /></td>
          <td class="u-tenue">a</td>
          <td><input v-model="f.hasta" type="time" class="hor-hora" /></td>
          <td><input v-model="f.box" placeholder="Box (opcional)" class="hor-box" /></td>
        </tr>
      </tbody>
    </table>

    <div class="hor-bloqueos">
      <label class="hor-titulo">Bloqueos</label>
      <div v-if="!bloqueosDelProf.length" class="hor-vacio">Sin bloqueos cargados.</div>
      <div v-for="b in bloqueosDelProf" :key="b.id" class="item hor-bloqueo">
        <div class="u-flex-1">
          <b>{{ BLOQ_TIPO[b.tipo as keyof typeof BLOQ_TIPO] || b.tipo }}</b>
          <span v-if="b.professional_id === null" class="u-fs-11 u-tenue"> (toda la clínica)</span>
          <div class="u-fs-12 u-suave">{{ fmtDateTime(b.desde) }} — {{ fmtDateTime(b.hasta) }}{{ b.motivo ? ' · ' + b.motivo : '' }}</div>
        </div>
        <button class="btn btn-ghost hor-quitar" @click="onQuitarBloqueo(b.id)">Quitar</button>
      </div>

      <div class="hor-nuevo">
        <div><label class="u-fs-12">Desde</label><input v-model="nuevoBloqueo.desde" type="datetime-local" class="hor-fecha" /></div>
        <div><label class="u-fs-12">Hasta</label><input v-model="nuevoBloqueo.hasta" type="datetime-local" class="hor-fecha" /></div>
        <div>
          <label class="u-fs-12">Tipo</label>
          <select v-model="nuevoBloqueo.tipo" class="hor-tipo">
            <option v-for="(v, k) in BLOQ_TIPO" :key="k" :value="k">{{ v }}</option>
          </select>
        </div>
        <div class="hor-motivo"><label class="u-fs-12">Motivo</label><input v-model="nuevoBloqueo.motivo" placeholder="Ej: Congreso" /></div>
        <label class="u-fila u-gap-6 u-fs-12"><input v-model="nuevoBloqueo.todaLaClinica" type="checkbox" /> Toda la clínica</label>
        <button class="btn" @click="onAgregarBloqueo">Bloquear</button>
      </div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cerrar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar horario</button>
    </template>
  </Modal>
</template>

<style scoped>
/* .btn-ghost:hover (0,2,0) pisa el color: por eso .btn.hor-quitar */
.hor-tabla{width:100%;border-collapse:collapse;margin-bottom:18px}
.hor-col-dia{width:110px}
.hor-dia{display:flex;gap:7px;align-items:center;font-size:13px}
.hor-hora{width:110px}
.hor-box{width:130px}
.hor-bloqueos{border-top:1px solid var(--border, #eee);padding-top:14px}
.hor-titulo{font-weight:600;font-size:13px;display:block;margin-bottom:8px}
.hor-vacio{color:var(--ink-faint);font-size:13px;padding:6px 0}
.hor-bloqueo{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border, #eee)}
.btn.hor-quitar{color:#a11}
.hor-nuevo{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-top:12px}
.hor-fecha{width:190px}
.hor-tipo{width:150px}
.hor-motivo{flex:1;min-width:150px}
</style>
