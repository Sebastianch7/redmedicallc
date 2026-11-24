<script setup lang="ts">
/**
 * Igual al bloque #portada de medicos.html:238-324. La carga inicial
 * (cargarPortada/cargarDestacados/cargarFiltros) vive en App.vue — acá solo
 * se lee el estado compartido, para no repetir el fetch cada vez que se
 * vuelve de Resultados a Portada (que en App.vue es un v-show, no un v-if).
 */
import { EspecialidadIcon } from '@redmedica/ui-kit'
import { STAFF_URL } from '@redmedica/supabase-client'
import { usePortada } from '../composables/usePortada'
import { useDestacados } from '../composables/useDestacados'
import { useBusqueda } from '../composables/useBusqueda'
import { usePerfilOverlay } from '../composables/usePerfilOverlay'
import Avatar from '../components/Avatar.vue'
import EstrellasDe from '../components/EstrellasDe.vue'
import TarjetaMini from '../components/TarjetaMini.vue'

const { cargando, error, datos } = usePortada()
const { destacados } = useDestacados()
const { buscarEspecialidad } = useBusqueda()
const { abrir } = usePerfilOverlay()
</script>

<template>
  <div v-if="error" class="cargando por-cargando">
    No pudimos cargar la portada. Probá recargar la página.
  </div>

  <template v-else>
    <!-- El lugar pagado, arriba de todo y rotulado — medicos.html:240-252 -->
    <section v-if="destacados.length" class="in">
      <div class="destacados-caja">
        <div class="dcab">
          <span class="dest por-dest">ESPACIO DESTACADO</span>
          <span class="dnota">
            Perfiles con membresía. Cumplen el mismo piso de calidad que el resto y rotan entre
            quienes la pagan.
          </span>
        </div>
        <div class="fila">
          <TarjetaMini
            v-for="m in destacados"
            :key="m.id"
            :medico="m"
            con-bio
            con-precio
            @abrir="abrir"
          />
        </div>
      </div>
    </section>

    <section class="in">
      <div class="sec-cab">
        <h2>Especialidades más buscadas</h2>
        <p>Elegí una y mirá quién atiende</p>
      </div>
      <div class="chips">
        <button
          v-for="e in datos?.especialidades || []"
          :key="e.nombre"
          type="button"
          class="chip"
          @click="buscarEspecialidad(e.nombre)"
        >
          <EspecialidadIcon :nombre="e.nombre" :size="18" /> {{ e.nombre }}<small>{{ e.cuantos }}</small>
        </button>
      </div>
    </section>

    <section class="in">
      <div class="sec-cab">
        <h2>Mejor puntuados</h2>
        <p>Por lo que escribieron sus pacientes</p>
      </div>
      <div class="fila">
        <div v-if="!(datos?.mejores || []).length" class="cargando">Todavía no hay nada acá.</div>
        <TarjetaMini v-for="m in datos?.mejores" :key="m.id" :medico="m" @abrir="abrir" />
      </div>
      <p class="por-nota">
        Solo entran profesionales con tres opiniones o más. Un 5,0 de una sola opinión no es una
        reputación.
      </p>
    </section>

    <section class="in">
      <div class="sec-cab">
        <h2>Se sumaron hace poco</h2>
        <p>Nuevos en la red</p>
      </div>
      <div class="fila">
        <div v-if="!(datos?.nuevos || []).length" class="cargando">Todavía no hay nada acá.</div>
        <TarjetaMini
          v-for="m in datos?.nuevos"
          :key="m.id"
          :medico="m"
          :con-puntaje="false"
          @abrir="abrir"
        />
      </div>
    </section>

    <section class="in">
      <div class="sec-cab">
        <h2>Opiniones recientes</h2>
        <p>Solo escribe quien se atendió</p>
      </div>
      <div v-if="!(datos?.opiniones || []).length" id="opiniones" class="vacio">
        Todavía no hay opiniones escritas.
      </div>
      <div v-else id="opiniones" class="ops">
        <div v-for="o in datos?.opiniones" :key="`${o.medico_id}-${o.de}`" class="opi" @click="abrir(o.medico_id)">
          <div class="estr"><EstrellasDe :puntaje="o.puntaje" /></div>
          <p>{{ o.texto }}</p>
          <div class="quien">
            <Avatar :nombre="o.medico" :foto="o.foto" class="por-av" />
            <div>
              <b>{{ o.medico }}</b>
              <span>{{ o.especialidad || '' }} · opinó {{ o.de }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="in" id="profesionales">
      <div class="pro">
        <div>
          <h2>¿Atendés pacientes?</h2>
          <p>
            RedMédica es el sistema de tu clínica y tu ficha pública en el mismo lugar. Lo que
            cargás una vez sirve para las dos cosas.
          </p>
          <ul>
            <li>Historia clínica, agenda, recetas y caja</li>
            <li>Videollamada sin instalar nada</li>
            <li>Tu perfil público con horarios y opiniones</li>
          </ul>
          <a :href="STAFF_URL + (STAFF_URL.includes('?') ? '&' : '?') + 'registro=crear'"><button class="btn">Quiero sumar mi clínica</button></a>
        </div>
        <div class="por-lateral">
          <div class="por-caja">
            <b class="por-tinta">Sobre los lugares destacados</b>
            <p class="por-p1">
              La membresía compra dos lugares: el <b>espacio destacado de esta portada</b> —arriba
              de todo, rotando entre quienes la pagan— y hasta
              <b>dos posiciones por búsqueda</b>.
            </p>
            <p class="por-p">
              Para ocupar cualquiera de los dos hace falta además tener el perfil completo y
              horarios publicados: pagar solo no alcanza. Y siempre va rotulado como
              <span class="dest por-dest">DESTACADO</span>, nunca disfrazado de resultado
              normal.
            </p>
            <p class="por-p">
              Desde tu sistema ves cuántas veces apareciste y cuántos abrieron tu perfil.
            </p>
          </div>
        </div>
      </div>
    </section>
  </template>

  <div v-if="cargando && !datos" class="cargando por-cargando">
    Cargando…
  </div>
</template>

<style scoped>
.por-cargando{grid-column:1/-1;text-align:center}
.por-dest{margin:0}
.por-nota{font-size:12.5px;color:var(--tenue);margin:10px 0 0}
/* .quien delante: iguala a la global .opi .quien .av (mismos valores) */
.quien .por-av{width:34px;height:34px;flex:0 0 34px;font-size:12px;margin:0}
.por-lateral{flex:0 1 300px}
.por-caja{background:#fff;border-radius:var(--r-sm);padding:18px;font-size:14px;color:var(--suave)}
.por-tinta{color:var(--tinta)}
.por-p1{margin:8px 0 0;font-size:13.5px}
.por-p{margin:10px 0 0;font-size:13.5px}
</style>
