<script setup lang="ts">
/** Igual al overlay #velo/#hoja de medicos.html:383,611-676. */
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { PORTAL_URL } from '@redmedica/supabase-client'
import { usePerfilOverlay } from '../composables/usePerfilOverlay'
import { usePerfilMedico } from '../composables/usePerfilMedico'
import Avatar from '../components/Avatar.vue'
import Estrellas from '../components/Estrellas.vue'
import EstrellasDe from '../components/EstrellasDe.vue'
import { MarcaIcon } from '@redmedica/ui-kit'
import { fmtFecha, fmtHorario, rangoFechas } from '../core/formato'
import { usePrevision } from '../composables/usePrevision'

const { abiertoId, cerrar } = usePerfilOverlay()
const { cargando, error, perfil, horarios, cargar } = usePerfilMedico()
const { mia, cargarTarifas, textoTarifa } = usePrevision()
const tarifa = computed(() => (abiertoId.value ? textoTarifa(abiertoId.value) : null))
watch(
  () => [abiertoId.value, mia.value],
  () => {
    if (abiertoId.value) void cargarTarifas([abiertoId.value])
  }
)

watch(abiertoId, (id) => {
  if (id) cargar(id)
})

function onBackdrop(e: MouseEvent) {
  if (e.target === e.currentTarget) cerrar()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') cerrar()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="velo" :class="{ v: abiertoId }" @click="onBackdrop">
    <div class="hoja">
      <button class="cerrar" @click="cerrar">×</button>

      <p v-if="cargando" class="cargando">Cargando…</p>
      <p v-else-if="error">No pudimos abrir este perfil.</p>

      <template v-else-if="perfil">
        <div class="pm-cab">
          <Avatar
            :nombre="perfil.nombre"
            :foto="perfil.foto"
            class="pm-av"
          />
          <div>
            <div v-if="perfil.destacado" class="dest">DESTACADO</div>
            <div class="nom pm-nom">
              {{ perfil.nombre }}
              <span v-if="perfil.verificado" title="Registro verificable" class="pm-ok"
                >✓</span
              >
            </div>
            <div class="esp">{{ perfil.especialidad || '' }}</div>
            <div class="don">{{ perfil.clinica || '' }}{{ perfil.ciudad ? ' · ' + perfil.ciudad : '' }}</div>
          </div>
          <div class="pm-lado">
            <Estrellas :puntaje="perfil.puntaje" :cuantas="perfil.cuantas_opiniones" />
          </div>
        </div>
        <p v-if="perfil.bio" class="pm-bio">{{ perfil.bio }}</p>

        <h3>Datos del profesional</h3>
        <div v-if="perfil.registro" class="dato">
          <span>Registro</span><span>{{ perfil.registro }}</span>
        </div>
        <div v-if="perfil.anios_experiencia" class="dato">
          <span>Experiencia</span><span>{{ perfil.anios_experiencia }} años</span>
        </div>
        <div v-if="(perfil.idiomas || []).length" class="dato">
          <span>Atiende en</span><span>{{ (perfil.idiomas || []).join(', ') }}</span>
        </div>
        <div v-if="tarifa?.monto" class="dato">
          <span>Consulta</span>
          <span>{{ tarifa.monto }} · {{ perfil.minutos_por_consulta }} min<br /><small :style="{ color: tarifa.convenio ? 'var(--verde)' : 'var(--suave)' }">{{ tarifa.etiqueta }}</small></span>
        </div>
        <div v-else-if="perfil.precio" class="dato">
          <span>Consulta</span>
          <span>{{ perfil.moneda }} {{ perfil.precio }} · {{ perfil.minutos_por_consulta }} min</span>
        </div>
        <div class="dato">
          <span>Videollamada</span><span>{{ perfil.atiende_online ? 'Sí' : 'Solo presencial' }}</span>
        </div>

        <template v-if="(perfil.sedes || []).length">
          <h3>Dónde atiende</h3>
          <div v-for="(s, i) in perfil.sedes" :key="i" class="dato">
            <span class="modo">
              <MarcaIcon :name="s.online ? 'red-y-conexion/telemedicina' : 'red-y-conexion/ubicacion'" :size="16" />
              {{ s.online ? 'Online' : 'Presencial' }}
            </span>
            <span>
              {{ s.nombre || '' }}
              <br v-if="s.direccion" />{{ s.direccion || '' }}{{ s.ciudad ? ' · ' + s.ciudad : '' }}
              <br v-if="s.telefono" />{{ s.telefono || '' }}
              <br v-if="s.mapa" /><a
                v-if="s.mapa"
                :href="s.mapa"
                target="_blank"
                rel="noopener"
                class="pm-mapa"
                >Ver en el mapa ›</a
              >
            </span>
          </div>
        </template>

        <template v-if="(perfil.experiencia || []).length">
          <h3>Experiencia</h3>
          <div v-for="(x, i) in perfil.experiencia" :key="i" class="exp">
            <div class="exp-cargo">{{ x.cargo }}</div>
            <div>{{ x.lugar }}{{ x.tipo ? ' · ' + x.tipo : '' }}</div>
            <div v-if="x.desde || x.hasta || x.lugar_fisico" class="exp-meta">
              {{ rangoFechas(x.desde, x.hasta) }}{{ (x.desde || x.hasta) && x.lugar_fisico ? ' · ' : '' }}{{ x.lugar_fisico || '' }}
            </div>
            <p v-if="x.detalle" class="exp-detalle">{{ x.detalle }}</p>
          </div>
        </template>

        <template v-if="(perfil.formacion || []).length">
          <h3>Formación</h3>
          <div v-for="(f, i) in perfil.formacion" :key="i" class="dato">
            <span>{{ f.anio || '' }}</span>
            <span>{{ f.titulo || '' }}{{ f.institucion ? ' · ' + f.institucion : '' }}</span>
          </div>
        </template>

        <template v-if="(perfil.publicaciones || []).length">
          <h3>Publicaciones</h3>
          <article v-for="pb in perfil.publicaciones" :key="pb.id" class="pub">
            <template v-for="m in (pb.media || []).slice(0, 1)" :key="m.url">
              <video v-if="m.tipo === 'video'" :src="m.url" controls preload="metadata" class="pub-media"></video>
              <img v-else :src="m.url" alt="" loading="lazy" class="pub-media" />
            </template>
            <div class="pub-cuerpo">
              <div v-if="pb.titulo" class="pub-tit">{{ pb.titulo }}</div>
              <p class="pub-txt">{{ pb.texto }}<span v-if="pb.texto.length >= 320">…</span></p>
              <div v-if="pb.cuando" class="pub-fecha">{{ fmtFecha(pb.cuando) }}</div>
            </div>
          </article>
        </template>

        <template v-if="(perfil.galeria || []).length">
          <h3>Su consultorio</h3>
          <div class="galeria">
            <template v-for="m in perfil.galeria" :key="m.url">
              <video v-if="m.tipo === 'video'" :src="m.url" controls preload="metadata"></video>
              <img v-else :src="m.url" alt="" loading="lazy" />
            </template>
          </div>
        </template>

        <h3>Próximos horarios</h3>
        <template v-if="horarios.length">
          <div class="slots">
            <span v-for="s in horarios" :key="s" class="slot">{{ fmtHorario(s) }}</span>
          </div>
          <p class="pm-agendar">
            <a :href="PORTAL_URL"><button class="btn">Entrar para agendar</button></a>
          </p>
          <p class="pm-aviso">
            Para agendar hace falta una cuenta: así tu historia queda guardada y podés ver después
            tus indicaciones.
          </p>
        </template>
        <p v-else class="pm-vacio">
          No hay horarios publicados para los próximos días.
        </p>

        <h3>Opiniones de pacientes</h3>
        <template v-if="(perfil.opiniones || []).length">
          <div v-for="(o, i) in perfil.opiniones" :key="i" class="op">
            <div class="opcab">
              <span>{{ o.de }}</span>
              <span class="pm-oro"><EstrellasDe :puntaje="o.puntaje" /></span>
            </div>
            <div v-if="o.texto" class="pm-texto">{{ o.texto }}</div>
            <div v-if="o.respuesta" class="resp"><b>Respuesta del profesional:</b> {{ o.respuesta }}</div>
          </div>
        </template>
        <p v-else class="pm-vacio">
          Todavía no hay opiniones. Solo pueden opinar pacientes que se atendieron con este
          profesional.
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.exp {
  padding: 10px 0;
  border-bottom: 1px solid var(--linea);
  font-size: 14.5px;
}
.exp-cargo {
  font-weight: 700;
}
.exp-meta {
  color: var(--suave);
  font-size: 13.5px;
}
.exp-detalle {
  margin: 4px 0 0;
  color: var(--suave);
  font-size: 14px;
}
.pub {
  border: 1px solid var(--linea);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 12px;
}
.pub-media {
  display: block;
  width: 100%;
  max-height: 320px;
  object-fit: cover;
  background: var(--linea);
}
.pub-cuerpo {
  padding: 12px 14px;
}
.pub-tit {
  font-weight: 700;
  margin-bottom: 4px;
}
.pub-txt {
  margin: 0;
  font-size: 14.5px;
  white-space: pre-line;
  overflow-wrap: anywhere;
}
.pub-fecha {
  margin-top: 6px;
  color: var(--tenue);
  font-size: 12.5px;
}
.galeria {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 8px;
}
.galeria img,
.galeria video {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 10px;
  background: var(--linea);
}
.pm-cab{display:flex;gap:15px;align-items:center;margin-bottom:6px}
.pm-av{width:74px;height:74px;flex:0 0 74px;margin:0}
.pm-nom{font-size:20px}
.pm-ok{color:var(--ok)}
.pm-lado{margin-left:auto;text-align:right}
.pm-bio{color:var(--suave);font-size:14.5px}
.pm-mapa{color:var(--verde);font-weight:600}
.pm-agendar{margin-top:14px}
.pm-aviso{color:var(--tenue);font-size:13px;margin-top:8px}
.pm-vacio{color:var(--suave);font-size:14px}
.pm-oro{color:var(--oro)}
.pm-texto{margin-top:5px}
</style>
