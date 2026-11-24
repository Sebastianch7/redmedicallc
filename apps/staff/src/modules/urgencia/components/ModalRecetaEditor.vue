<script setup lang="ts">
/**
 * Editor de receta — igual a `openRxEditor()`/`rxRowHTML()`/`collectRxItems()`
 * de index.html:5472-5550, con sus ayudas (T5.18): aviso de paciente
 * pediátrico con su peso, buscador del catálogo de medicamentos al escribir
 * (`rxSugerir()`), rango de dosis pediátrica calculado por la base
 * (`rxDosisPediatrica()` — el sistema calcula y avisa, no receta) y la barra
 * "Mis recetas" (`rx_packages`). "Guardar e imprimir" igual a `saveRx(…, true)`.
 */
import { reactive, ref, watch } from 'vue'
import { useNotify, Icon, Modal } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import { useRecetas } from '../composables/useRecetas'
import { useDocumentos } from '../../documentos/composables/useDocumentos'
import * as api from '../api'
import { dosisPediatricaTexto } from '../helpers'

const props = defineProps<{ enc: EncuentroDocumento }>()
const { editorAbierto, rxIdActual, items, notas, guardando, error, cerrarEditor, agregarFila, quitarFila, guardar, eliminar } = useRecetas()
const { imprimirReceta } = useDocumentos()
const { toast } = useNotify()

const pediatrico = ref<api.ContextoPediatrico | null>(null)
const paquetes = ref<api.PaqueteReceta[]>([])
/** Sugerencias del buscador, por renglón (solo una lista abierta a la vez). */
const sugerencias = reactive<{ fila: number | null; lista: api.SugerenciaMedicamento[] }>({ fila: null, lista: [] })
/** Dosis pediátrica calculada, por renglón. */
const dosisPed = reactive<Record<number, api.DosisPediatrica>>({})
let temporizador: ReturnType<typeof setTimeout> | null = null

watch(editorAbierto, async (abierto) => {
  if (!abierto) return
  for (const k of Object.keys(dosisPed)) delete dosisPed[Number(k)]
  cerrarSugerencias()
  pediatrico.value = null
  const [ctx, pk] = await Promise.all([api.cargarContextoPediatrico(props.enc.patientId), api.cargarPaquetesReceta()])
  pediatrico.value = ctx
  paquetes.value = pk
})

function cerrarSugerencias(): void {
  sugerencias.fila = null
  sugerencias.lista = []
}

/** Igual a `rxSugerir()`: desde 3 letras, con una pausa de 220 ms para no consultar por cada tecla. */
function onEscribirMedicamento(i: number): void {
  const texto = (items.value[i]?.medication || '').trim()
  cerrarSugerencias()
  if (temporizador) clearTimeout(temporizador)
  if (texto.length < 3) return
  temporizador = setTimeout(async () => {
    const lista = await api.buscarMedicamento(texto)
    if (lista.length && items.value[i]?.medication.trim() === texto) {
      sugerencias.fila = i
      sugerencias.lista = lista
    }
  }, 220)
}

async function elegirSugerencia(i: number, m: api.SugerenciaMedicamento): Promise<void> {
  const it = items.value[i]
  it.medication = m.generico
  if (!it.dose.trim()) it.dose = [m.dosis, m.via].filter(Boolean).join(' · ')
  cerrarSugerencias()
  const ctx = pediatrico.value
  if (ctx?.esPediatrico && ctx.peso) {
    const d = await api.dosisPediatrica(m.generico, ctx.peso, ctx.edadMeses)
    if (d) dosisPed[i] = d
    else delete dosisPed[i]
  }
}

function usarDosis(i: number): void {
  const d = dosisPed[i]
  if (d) items.value[i].dose = dosisPediatricaTexto(d)
}

function onQuitarFila(i: number): void {
  quitarFila(i)
  // Las dosis calculadas siguen al renglón: se corren los índices de los de abajo.
  const nuevas: Record<number, api.DosisPediatrica> = {}
  for (const [k, v] of Object.entries(dosisPed)) {
    const n = Number(k)
    if (n < i) nuevas[n] = v
    else if (n > i) nuevas[n - 1] = v
  }
  for (const k of Object.keys(dosisPed)) delete dosisPed[Number(k)]
  Object.assign(dosisPed, nuevas)
}

/** Igual a `applyRxPackage()`: agrega los medicamentos del paquete (si la única fila está vacía, la reemplaza). */
function aplicarPaquete(p: api.PaqueteReceta): void {
  if (items.value.length === 1 && !items.value[0].medication.trim()) items.value.splice(0, 1)
  for (const it of p.items) items.value.push({ medication: it.medication || '', dose: it.dose || '', instructions: it.instructions || '' })
  toast(`✓ Receta "${p.name}" agregada`, 'ok')
}

async function guardarComoPaquete(): Promise<void> {
  const validos = items.value.map((it) => ({ medication: it.medication.trim(), dose: it.dose.trim(), instructions: it.instructions.trim() })).filter((it) => it.medication)
  if (!validos.length) return void toast('Agregá medicamentos antes de guardar el paquete', 'err')
  const name = prompt('Nombre del paquete de receta (ej: "Alta post-infarto", "Gastroenteritis"):')
  if (!name || !name.trim()) return
  try {
    await api.guardarPaqueteReceta(name.trim(), validos)
  } catch (e) {
    return void toast('Error: ' + (e instanceof Error ? e.message : ''), 'err')
  }
  toast('✓ Paquete de receta guardado', 'ok')
  paquetes.value = await api.cargarPaquetesReceta()
}

async function eliminarPaquete(p: api.PaqueteReceta): Promise<void> {
  if (!confirm('¿Eliminar este paquete de receta?')) return
  try {
    await api.eliminarPaqueteReceta(p.id)
  } catch {
    return void toast('No se pudo eliminar', 'err')
  }
  paquetes.value = await api.cargarPaquetesReceta()
}

async function onGuardar(imprimir = false): Promise<void> {
  const r = await guardar(props.enc)
  if (r.ok) {
    toast('Receta guardada', 'ok')
    if (r.fallo) toast('No se pudo revisar la receta. Revisala vos.', 'err')
    if (imprimir && r.id && !(await imprimirReceta(r.id))) toast('Se guardó, pero no se pudo imprimir', 'err')
  }
}

async function onEliminar(): Promise<void> {
  const ok = await eliminar(props.enc)
  if (ok) toast('Receta eliminada', 'ok')
}
</script>

<template>
  <Modal :open="editorAbierto" size="xl" :title="rxIdActual ? 'Receta' : 'Nueva receta'" @update:open="cerrarEditor">
    <div v-if="error" class="note note-err">{{ error }}</div>

    <div v-if="pediatrico?.esPediatrico" class="note u-mb-12" :class="pediatrico.peso ? 'note-info' : 'note-err'">
      <b><Icon name="bebe" :size="16" /> Paciente pediátrico</b> · {{ Math.floor((pediatrico.edadMeses || 0) / 12) }} años {{ (pediatrico.edadMeses || 0) % 12 }} meses
      <template v-if="pediatrico.peso">
        · <b>{{ pediatrico.peso }} kg</b> <span class="rxe-fecha-peso">(del {{ pediatrico.pesoFecha ? fmtDate(pediatrico.pesoFecha) : '—' }})</span>
        <div class="u-fs-125 u-mt-4">Al elegir un medicamento del buscador se calcula la dosis según el peso.</div>
      </template>
      <template v-else>
        · <b>sin peso registrado</b>
        <div class="u-fs-125 u-mt-4">Cargá el peso en la consulta para que el sistema pueda calcular la dosis.</div>
      </template>
    </div>

    <div class="pkg-bar">
      <span class="pkg-bar-label"><Icon name="caja" :size="14" /> Mis recetas:</span>
      <button v-for="p in paquetes" :key="p.id" type="button" class="pkg-chip" :title="p.items.map((i) => i.medication).join(', ')" @click="aplicarPaquete(p)">
        {{ p.name }}<span class="pkg-chip-x" role="button" :aria-label="'Eliminar ' + p.name" @click.stop="eliminarPaquete(p)">×</span>
      </button>
      <span v-if="!paquetes.length" class="pkg-bar-empty">todavía no tenés — armá una y guardala</span>
      <button type="button" class="pkg-chip pkg-chip-add" @click="guardarComoPaquete"><Icon name="guardar" :size="14" /> Guardar como paquete</button>
    </div>

    <div class="items-head rx"><div>Medicamento</div><div>Dosis / presentación</div><div>Indicaciones</div><div></div></div>
    <template v-for="(it, i) in items" :key="i">
      <div class="item-row rx">
        <div class="rxe-celda-med">
          <input v-model="it.medication" placeholder="Medicamento" autocomplete="off" :aria-label="'Medicamento ' + (i + 1)" @input="onEscribirMedicamento(i)" @blur="cerrarSugerencias" />
          <div v-if="sugerencias.fila === i" class="rx-sug">
            <!-- mousedown, no click: el blur del campo llegaría antes que el click -->
            <div v-for="m in sugerencias.lista" :key="m.generico + (m.dosis || '') + (m.via || '')" class="rx-sug-item" @mousedown.prevent="elegirSugerencia(i, m)">
              <div class="rx-sug-nom">
                {{ m.generico }} <b v-if="m.dosis">{{ m.dosis }}</b> <span v-if="m.via" class="rx-sug-via">{{ m.via }}</span>
              </div>
              <div v-if="m.comerciales?.length" class="rx-sug-sub">También: {{ m.comerciales.slice(0, 3).join(', ') }}</div>
              <div v-if="m.notas" class="rx-sug-nota">⚠ {{ m.notas }}</div>
            </div>
          </div>
        </div>
        <input v-model="it.dose" placeholder="Dosis / presentación" :aria-label="'Dosis ' + (i + 1)" />
        <input v-model="it.instructions" placeholder="Indicaciones" :aria-label="'Indicaciones ' + (i + 1)" />
        <button class="del-row" title="Quitar" :aria-label="'Quitar renglón ' + (i + 1)" @click="onQuitarFila(i)">×</button>
      </div>
      <div v-if="dosisPed[i]" class="rx-ped" :class="dosisPed[i].contraindicado ? 'mal' : dosisPed[i].ok === false ? 'gris' : dosisPed[i].advertencias?.length ? 'ojo' : ''">
        <template v-if="dosisPed[i].contraindicado">
          <b>⛔ {{ dosisPed[i].generico }} — contraindicado en pediatría</b>
          <div>{{ dosisPed[i].advertencia }}</div>
        </template>
        <b v-else-if="dosisPed[i].ok === false">ℹ {{ dosisPed[i].error }}</b>
        <template v-else>
          <b><Icon name="bebe" :size="14" /> {{ dosisPed[i].generico }} para {{ pediatrico?.peso }} kg</b>
          <div class="rx-ped-dosis">{{ dosisPed[i].resumen }}</div>
          <div v-if="dosisPed[i].advertencias?.length" class="rx-ped-avisos">
            <div v-for="a in dosisPed[i].advertencias" :key="a">⚠ {{ a }}</div>
          </div>
          <div class="rx-ped-pie">
            Rango orientativo. La dosis exacta depende de la indicación y la decidís vos.
            <button type="button" class="btn btn-ghost rxe-btn-usar" @click="usarDosis(i)">Usar en la receta</button>
          </div>
        </template>
      </div>
    </template>
    <button class="btn" @click="agregarFila">+ Agregar medicamento</button>
    <div class="field rxe-notas"><label>Indicaciones generales (opcional)</label><textarea v-model="notas" rows="2"></textarea></div>

    <template #footer>
      <button v-if="rxIdActual" class="btn btn-danger" @click="onEliminar">Eliminar</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrarEditor">Volver</button>
      <button class="btn" :disabled="guardando" @click="onGuardar(false)">Guardar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar(true)">Guardar e imprimir</button>
    </template>
  </Modal>
</template>

<style scoped>
.rxe-fecha-peso{font-size:12px;opacity:.8}
.rxe-celda-med{position:relative}
.rxe-btn-usar{margin-left:8px;padding:3px 10px;font-size:12px}
.rxe-notas{margin-top:16px}
</style>
