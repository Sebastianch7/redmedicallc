<script setup lang="ts">
/**
 * Ficha del médico en el buscador — igual a `fichaMedico()`/`elegirSede()`
 * de portal.html:2219-2290. La sede elegida es estado local del componente
 * (en el original es un objeto global `SEDE_ELEGIDA` indexado por id, porque
 * ahí se reconstruye la tarjeta a mano con `outerHTML`; acá cada tarjeta ya
 * es su propia instancia, así que un `ref` local alcanza).
 */
import { computed, ref } from 'vue'
import Icon from '../../../core/Icon.vue'
import EstrellasDe from '../../../components/EstrellasDe.vue'
import { iniciales } from '../../../core/iniciales'
import { usePerfilMedico } from '../../../core/perfilMedico'
import { useAgendarTelemedicina } from '../../../core/agendarTelemedicina'
import { useMostrarAgenda } from '../../../core/mostrarAgenda'
import { useAgendaCorta } from '../composables/useAgendaCorta'
import type { MedicoRed } from '../composables/useRed'
import { usePrevision } from '../../../core/prevision'

const props = defineProps<{ medico: MedicoRed }>()

const { abrir: abrirPerfil } = usePerfilMedico()
const { agendas, masHoras } = useAgendaCorta()
const { abrir: abrirAgenda, elegirDia, elegirHora } = useAgendarTelemedicina()
const { mostrandoAgenda } = useMostrarAgenda()

const { textoTarifa } = usePrevision()
const tarifa = computed(() => textoTarifa(props.medico.id))

const sedeElegida = ref(0)
const sedes = computed(() => props.medico.sedes || [])
const sede = computed(() => sedes.value[sedeElegida.value] || null)
const agenda = computed(() => agendas[props.medico.id])

function soloHora(s: string): string {
  return new Date(s).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
}
function fechaDia(iso: string): { titulo: string; sub: string } {
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const f = new Date(iso + 'T12:00:00')
  const d = new Date(f)
  d.setHours(0, 0, 0, 0)
  const dif = Math.round((d.getTime() - hoy.getTime()) / 86400000)
  const titulo = dif === 0 ? 'Hoy' : dif === 1 ? 'Mañana' : f.toLocaleDateString('es', { weekday: 'short' }).replace('.', '')
  return { titulo, sub: f.toLocaleDateString('es', { day: 'numeric', month: 'short' }).replace('.', '') }
}

const maxFilas = computed(() => {
  if (!agenda.value || !agenda.value.dias.length) return 0
  const tope = agenda.value.todas ? 99 : 4
  return Math.min(tope, Math.max(...agenda.value.dias.map((d) => d.horas.length)))
})
const hayMasHoras = computed(() => (agenda.value?.dias || []).some((d) => d.horas.length > maxFilas.value))

/** "Agendar cita" del pie ("Card de médico", 05-componentes-ui.md): abre el calendario de
 *  reserva del médico, igual que `agendarRapido` pero sin hora elegida. */
async function agendar(): Promise<void> {
  await abrirPerfil(props.medico.id)
  mostrandoAgenda.value = true
  await abrirAgenda(props.medico.id)
}

/** Reserva desde la ficha: la hora ya está elegida, solo falta el motivo — igual a `agendarRapido()` de portal.html:2371-2381. */
async function agendarRapido(cuando: string): Promise<void> {
  await abrirPerfil(props.medico.id)
  mostrandoAgenda.value = true
  await abrirAgenda(props.medico.id)
  const k = cuando.slice(0, 10)
  elegirDia(k)
  elegirHora(cuando)
}
</script>

<template>
  <div class="ficha">
    <div class="ficha-cab" @click="abrirPerfil(medico.id)">
      <div class="av-med tmr-av">
        <img v-if="medico.foto" :src="medico.foto" alt="" />
        <template v-else>{{ iniciales(medico.nombre) }}</template>
      </div>
      <div class="crece">
        <div class="tmr-nombre">
          {{ medico.nombre }}
          <span v-if="medico.verificado" class="tilde" :title="`Registro ${medico.registro || ''} verificable`"><Icon name="verificado" :size="15" /></span>
        </div>
        <div class="fs-85 t-gris">
          <span class="t-verde-2 fw6">{{ medico.especialidad || '' }}</span>
          <span class="t-verde fw6"> · Ver más</span>
        </div>
        <div v-if="medico.puntaje" class="fs-85 mt-15">
          <span class="tmr-estrellas"><EstrellasDe :puntaje="medico.puntaje" /></span>
          <span class="tmr-opiniones">{{ medico.opiniones }} {{ medico.opiniones === 1 ? 'opinión' : 'opiniones' }}</span>
        </div>
        <div v-else class="fs-78 t-tenue mt-15">Sin opiniones todavía</div>
        <span v-if="medico.plan" class="et2 tmr-plan">Acepta plan</span>
        <div v-if="tarifa?.monto" class="precio-prev">
          <span>Teleconsulta</span> <b>{{ tarifa.monto }}</b>
          <span class="et-prev" :class="{ conv: tarifa.convenio }">{{ tarifa.etiqueta }}</span>
        </div>
      </div>
    </div>

    <div v-if="sedes.length > 1" class="sede-tabs">
      <button
        v-for="(s, i) in sedes"
        :key="i"
        type="button"
        class="sede-tab"
        :class="{ act: i === sedeElegida }"
        @click.stop="sedeElegida = i"
      >
        {{ s.online ? 'Online' : s.nombre || `Dirección ${i + 1}` }}
      </button>
    </div>

    <div v-if="sede" class="sede-cuerpo">
      <div class="tmr-sede">
        <span class="fijo"><Icon :name="sede.online ? 'pantalla' : 'lugar'" :size="17" /></span>
        <div class="crece">
          <div class="fw6 fs-85">{{ sede.nombre || '' }}</div>
          <div v-if="sede.direccion" class="fs-80 t-gris">{{ sede.direccion }}</div>
          <div v-if="sede.ciudad" class="fs-78 t-tenue">{{ sede.ciudad }}</div>
          <div v-if="sede.telefono" class="fs-78 t-tenue">{{ sede.telefono }}</div>
          <a v-if="sede.mapa" :href="sede.mapa" target="_blank" rel="noopener" @click.stop class="fs-78 t-verde fw6">Ver en el mapa ›</a>
        </div>
        <div v-if="sede.precio" class="tmr-precio">{{ sede.moneda || 'USD' }} {{ sede.precio }}</div>
      </div>
      <div v-if="!sede.online" class="nota-sede">Esta dirección es presencial: la hora se pide llamando. Por la app se reserva la <b>teleconsulta</b>.</div>
    </div>

    <div class="ficha-agenda">
      <div v-if="!agenda || agenda.cargando" class="cargando tmr-cargando">Buscando horarios…</div>
      <div v-else-if="agenda.error" class="nota-sede">No pudimos cargar los horarios. {{ agenda.error }}</div>
      <div v-else-if="!agenda.dias.length" class="nota-sede">
        Sin horarios libres en los próximos días.
        <button class="btn btn-fant btn-sm btn-full mt-50" @click="abrirPerfil(medico.id)">Ver su calendario completo</button>
      </div>
      <template v-else>
        <div class="ag-grid">
          <div v-for="d in agenda.dias" :key="d.dia" class="ag-col">
            <div class="ag-dia"><b>{{ fechaDia(d.dia).titulo }}</b><span>{{ fechaDia(d.dia).sub }}</span></div>
            <button v-for="s in d.horas.slice(0, maxFilas)" :key="s" type="button" class="hora-mini" @click="agendarRapido(s)">{{ soloHora(s) }}</button>
            <span v-for="i in Math.max(maxFilas - Math.min(d.horas.length, maxFilas), 0)" :key="'h' + i" class="hora-vacia">–</span>
          </div>
        </div>
        <div class="ag-pie">
          <button v-if="hayMasHoras && !agenda.todas" type="button" class="ag-mas" @click="masHoras(medico.id)">Mostrar más horas ⌄</button>
          <button type="button" class="ag-mas" @click="abrirPerfil(medico.id)">Otros días ›</button>
        </div>
      </template>
    </div>

    <!-- Pie de "Card de médico" (05-componentes-ui.md). Agendar solo si hay horarios libres,
         mismo criterio que la tarjeta de resultados del directorio. -->
    <div class="ficha-acciones">
      <button type="button" class="btn btn-sec btn-sm" @click="abrirPerfil(medico.id)">Ver perfil</button>
      <button v-if="agenda && !agenda.cargando && agenda.dias.length" type="button" class="btn btn-sm" @click="agendar">Agendar cita</button>
    </div>
  </div>
</template>

<style scoped>
.tmr-av{width:66px;height:66px;flex:0 0 66px;font-size:1.15rem}
.tmr-nombre{font-weight:700;font-size:1rem;line-height:1.25}
.tmr-estrellas{color:var(--oro, #96660c);letter-spacing:.04em}
.tmr-opiniones{color:var(--gris-2);margin-left:.3rem}
.tmr-plan{margin-top:.3rem;display:inline-block}
.tmr-sede{display:flex;gap:.45rem}
.tmr-precio{flex:none;text-align:right;font-weight:700;font-size:.88rem}
.tmr-cargando{padding:.7rem}
</style>
