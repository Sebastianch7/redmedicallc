<script setup lang="ts">
/**
 * Lista + alta de profesionales — igual a `openProfessionals()`/
 * `addProfessional()` de index.html:3546-3597.
 */
import { computed, ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { PALETTE } from '../types'
import { useProfesionales } from '../composables/useProfesionales'

const { abierta, vista, cargando, professionals, especialidades, cerrar, editar, agregar } = useProfesionales()
const { toast } = useNotify()

const nombre = ref('')
const especialidad = ref('')
const matricula = ref('')
const telefono = ref('')
const color = ref(PALETTE[0])
const agregando = ref(false)

const nextColor = computed(() => PALETTE[professionals.value.length % PALETTE.length])

function resetForm(): void {
  nombre.value = ''
  especialidad.value = ''
  matricula.value = ''
  telefono.value = ''
  color.value = nextColor.value
}
resetForm()

function faltaDe(p: (typeof professionals.value)[number]): string[] {
  return [!p.foto_url && 'foto', !p.bio && 'biografía', (!p.formacion || !p.formacion.length) && 'estudios'].filter(
    (x): x is string => !!x
  )
}

async function onAgregar(): Promise<void> {
  const name = nombre.value.trim()
  if (!name) {
    toast('Escribí el nombre', 'err')
    return
  }
  agregando.value = true
  try {
    await agregar({ name, specialty: especialidad.value, license: matricula.value, phone: telefono.value, color: color.value })
    resetForm()
    toast('Profesional agregado', 'ok')
  } catch (e) {
    toast('Error: ' + (e instanceof Error ? e.message : 'no se pudo agregar'), 'err')
  } finally {
    agregando.value = false
  }
}
</script>

<template>
  <Modal :open="abierta && vista === 'lista'" variant="dialog" size="lg" title="Profesionales" @update:open="cerrar">
    <div v-if="cargando" class="list-empty">Cargando…</div>
    <div v-else class="list">
      <div v-if="!professionals.length" class="list-empty">Todavía no hay profesionales.</div>
      <div v-for="p in professionals" :key="p.id" class="list-row row-clickable" @click="editar(p.id)">
        <span class="color-dot" :style="{ background: p.color || '#0f4d3d' }"></span>
        <div class="lr-main">
          <div class="lr-title">{{ p.name }}</div>
          <div class="lr-sub">
            {{ p.specialty || 'Sin especialidad' }}<template v-if="p.license"> · {{ p.license }}</template>
            <template v-if="p.en_directorio">
              <span v-if="faltaDe(p).length" class="prof-incompleto"> · perfil incompleto: falta {{ faltaDe(p).join(', ') }}</span>
              <span v-else class="prof-completo"> · perfil completo</span>
            </template>
            <span v-else class="u-tenue"> · fuera del directorio</span>
          </div>
        </div>
        <span class="lr-open">Editar ›</span>
      </div>
    </div>

    <div class="section-label prof-sec-agregar">Agregar profesional</div>
    <div class="add-form">
      <input v-model="nombre" placeholder="Nombre (Dr/a. …)" autocomplete="off" />
      <select v-model="especialidad">
        <option value="">— Elegir —</option>
        <option v-for="e in especialidades" :key="e.nombre" :value="e.nombre">
          {{ e.telemedicina ? '' : '· ' }}{{ e.nombre }}{{ e.telemedicina ? '' : ' (no aplica telemedicina)' }}
        </option>
      </select>
      <input v-model="matricula" placeholder="Matrícula / MPPS" autocomplete="off" />
      <input v-model="telefono" placeholder="Teléfono" autocomplete="off" />
      <input v-model="color" type="color" class="prof-color" />
      <button class="btn btn-primary" :disabled="agregando" @click="onAgregar">Agregar</button>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn" @click="cerrar">Cerrar</button>
    </template>
  </Modal>
</template>

<style scoped>
.prof-incompleto{color:#8a5f0b}
.prof-completo{color:#1a6b46}
.prof-sec-agregar{margin-top:16px}
/* (0,2,0) le gana a `.add-form input` (0,1,1), que fija flex y padding. */
.prof-color{width:46px;padding:3px;flex:none}
</style>
