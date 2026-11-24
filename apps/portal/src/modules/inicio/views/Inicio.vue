<script setup lang="ts">
/** Igual a `vistaInicio()` de portal.html:1194-1291. */
import { computed } from 'vue'
import { cuandoRelativo, fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { ir, useEstadoPortal } from '../../../core/estado'
import { useDescarga } from '../../../core/useDescarga'
import { usePagoTeleconsulta } from '../../../core/pagoTeleconsulta'
import { useVideollamada } from '../../../core/videollamada'
import { iniciales } from '../../../core/iniciales'
import AccesoFila from '../../../components/AccesoFila.vue'
import PieApp from '../../../components/PieApp.vue'
import TarjetaPerfil from '../components/TarjetaPerfil.vue'
import BloqueAvisos from '../components/BloqueAvisos.vue'
import BloqueControles from '../components/BloqueControles.vue'
import BloqueOpinar from '../components/BloqueOpinar.vue'
import BloquePromocionado from '../components/BloquePromocionado.vue'
import { useInicio } from '../composables/useInicio'

const { datos, inicio, clinicas } = useEstadoPortal()
const { abrir: abrirDescarga } = useDescarga()
const { abrir: abrirPagoTeleconsulta } = usePagoTeleconsulta()
const { entrar: entrarVideollamada } = useVideollamada()
const { histMensaje, histEnviando, pedirHistorial } = useInicio()

const paciente = computed(() => datos.value!.paciente)
const cita = computed(() => inicio.value?.proxima_cita)
/** Badge de "Card de cita" (05-componentes-ui.md), del estado real de la cita — no del pago,
 *  que ya se muestra aparte y no dice si la clínica confirmó. Sin estado conocido, sin badge. */
const badgeCita = computed<{ texto: string; clase: string } | null>(() => {
  switch (cita.value?.estado) {
    case 'confirmada':
      return { texto: 'Confirmada', clase: 'ok' }
    case 'agendada':
      return { texto: 'Agendada', clase: '' }
    case 'en_sala':
      return { texto: 'En sala de espera', clase: 'esp' }
    default:
      return null
  }
})
const clinicasActivas = computed(() => clinicas.value.filter((c) => c.estado === 'activo').length)

function abrirPago(): void {
  if (cita.value?.cita_id) abrirPagoTeleconsulta(cita.value.cita_id, cita.value.clinica_id || '', cita.value.precio)
}
function entrarVideo(): void {
  if (cita.value?.cita_id) entrarVideollamada(cita.value.cita_id)
}
</script>

<template>
  <!-- En el teléfono es una sola columna en este orden; desde 1024px, perfil y datos van a la derecha (ver estilos). -->
  <div class="inicio">
    <div class="inicio-perfil"><TarjetaPerfil /></div>

    <div class="col inicio-principal">
      <div v-if="cita" class="hero">
        <div class="hero-cab">
          <div class="et"><Icon name="agenda" :size="13" /> Próxima cita · {{ cuandoRelativo(cita.inicio) }}</div>
          <span v-if="badgeCita" class="et2" :class="badgeCita.clase">{{ badgeCita.texto }}</span>
        </div>
        <div class="t">{{ cita.medico || 'Profesional' }}</div>
        <div v-if="cita.especialidad" class="s">{{ cita.especialidad }}</div>
        <div class="s">
          <Icon :name="cita.telemedicina ? 'video' : 'lugar'" :size="14" />
          {{ fecha(cita.inicio, true) }}{{ cita.motivo ? ' · ' + cita.motivo : '' }}
        </div>
        <template v-if="cita.telemedicina && cita.cita_id">
          <!-- La consulta se paga antes: sin pago confirmado no hay sala. -->
          <template v-if="cita.requiere_pago && cita.pago !== 'confirmado'">
            <div v-if="cita.pago === 'esperando'" class="s inicio-pago-espera">
              ⏳ Tu pago está en verificación. Te avisamos apenas lo confirmen.
            </div>
            <template v-else>
              <button class="btn" @click="abrirPago"><Icon name="bajar" :size="18" className="sm" /> Pagar y reservar la sala</button>
              <div class="s mt-50">Esta consulta se paga antes de la videollamada.</div>
            </template>
          </template>
          <button v-else class="btn" @click="entrarVideo"><Icon name="video" :size="18" className="sm" /> Entrar a la videollamada</button>
        </template>
    </div>

    <BloqueAvisos />
    <BloqueControles />
    <BloqueOpinar />
    <BloquePromocionado />

    <div class="sec-tit">Tu salud</div>
    <div class="acc-lista">
      <AccesoFila
        icono="gestion-clinica/resultados"
        titulo="Resultados de exámenes"
        :sub="
          inicio?.resultados_nuevos
            ? inicio.resultados_nuevos === 1
              ? 'Llegó 1 en el último mes'
              : `Llegaron ${inicio.resultados_nuevos} en el último mes`
            : 'Ver todos tus estudios'
        "
        :cuantos="inicio?.resultados_nuevos"
        @click="ir('resultados')"
      />
      <AccesoFila
        icono="gestion-clinica/recipe"
        titulo="Recetas y certificados"
        :sub="inicio?.recetas_activas ? (inicio.recetas_activas === 1 ? '1 reciente' : `${inicio.recetas_activas} recientes`) : 'Ver y descargar'"
        @click="ir('recetas')"
      />
      <AccesoFila
        icono="red-y-conexion/chat"
        titulo="Hablar con mi médico"
        :sub="
          inicio?.mensajes_sin_leer
            ? inicio.mensajes_sin_leer === 1
              ? '1 mensaje sin leer'
              : `${inicio.mensajes_sin_leer} mensajes sin leer`
            : 'Sobre una consulta que ya tuviste'
        "
        :cuantos="inicio?.mensajes_sin_leer"
        @click="ir('chat')"
      />
      <AccesoFila
        icono="gestion-clinica/historia-clinica"
        titulo="Mi historia médica"
        :sub="clinicasActivas > 1 ? `Las ${clinicasActivas} clínicas en una sola línea de tiempo` : 'Consultas, estudios y tratamientos'"
        @click="ir('historia')"
      />
    </div>

    <div class="sec-tit">Consultar</div>
    <div class="acc-lista">
      <AccesoFila icono="red-y-conexion/buscar-medico" titulo="Buscar un especialista" sub="Videollamada con médicos de la red" @click="ir('red')" />
      <AccesoFila icono="red-y-conexion/videollamada" titulo="Mis videollamadas" sub="Ver, pagar o cancelar" @click="ir('teleconsultas')" />
    </div>
    </div>

    <div class="col inicio-lateral">
      <div class="sec-tit">Mis datos</div>
      <div class="card inicio-datos">
        <div class="inicio-datos-cab">
          <div class="av-med inicio-av">{{ iniciales(paciente.nombre) }}</div>
          <div class="crece">
            <div class="inicio-nombre">{{ paciente.nombre }}</div>
            <div class="fs-78 t-tenue">
              {{ paciente.documento }}{{ paciente.nacimiento ? ' · ' + fecha(paciente.nacimiento) : '' }}
            </div>
          </div>
        </div>
        <div class="dato-grid">
          <div class="dato"><dt>Grupo sanguíneo</dt><dd>{{ paciente.grupo_sanguineo || '—' }}</dd></div>
          <div class="dato"><dt>Alergias</dt><dd>{{ paciente.alergias || 'Ninguna' }}</dd></div>
        </div>
        <div class="inicio-botones">
          <button class="btn btn-sec btn-sm" @click="ir('ficha')">Mi ficha</button>
          <button class="btn btn-fant btn-sm" @click="abrirDescarga('antecedentes')">Descargar…</button>
          <button class="btn btn-fant btn-sm" @click="ir('clinicas')">Mis clínicas</button>
        </div>
    </div>

    <div v-if="!inicio?.historial_completo" class="card">
      <h3>Tu historial completo</h3>
      <p class="inicio-hist-texto">
        Ahora ves tu información del último año. Podés pedirle a la clínica que te abra el historial completo.
      </p>
      <div v-if="histMensaje" class="aviso mt-60" :class="histMensaje.tipo">{{ histMensaje.texto }}</div>
      <button class="btn btn-sec btn-full btn-sm mt-60" :disabled="histEnviando" @click="pedirHistorial">
        Pedir mi historial completo
      </button>
    </div>

    <button v-if="inicio?.solicitudes_pendientes" class="aviso info aviso-boton" @click="ir('solicitudes')">
      <span>
        Tenés <b>{{ inicio.solicitudes_pendientes }}</b> solicitud{{ inicio.solicitudes_pendientes === 1 ? '' : 'es' }} esperando
        respuesta de la clínica.
      </span>
      <span class="aviso-ver">Ver ›</span>
    </button>
    </div>

    <PieApp />
  </div>
</template>

<style scoped>
/* .hero .s fija margin-top con (0,2,0): se le antepone .hero para ganarle sin depender del orden */
.hero .inicio-pago-espera{margin-top:.8rem;opacity:1}
.inicio-datos{padding-bottom:.75rem}
.inicio-datos-cab{display:flex;gap:.8rem;align-items:center;margin-bottom:.85rem}
.inicio-av{width:46px;height:46px;flex:0 0 46px;font-size:.95rem}
.inicio-nombre{font-weight:700;font-size:.98rem}
.inicio-botones{display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.8rem}
.inicio-hist-texto{font-size:.87rem;color:var(--gris)}
@media(min-width:1024px){
  .inicio{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);
    grid-template-areas:"princ perfil" "princ lat" "pie pie";grid-template-rows:auto 1fr auto;column-gap:1.5rem;align-items:start}
  .inicio-perfil{grid-area:perfil}
  .inicio-principal{grid-area:princ}
  .inicio-lateral{grid-area:lat}
  .inicio > :deep(.pie-app){grid-area:pie}
  .inicio-principal > .sec-tit:first-child{margin-top:.2rem}
}
</style>
