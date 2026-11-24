<script setup lang="ts">
/**
 * Perfil del médico: formación, experiencia y opiniones — igual a
 * `verPerfilMedico()` de portal.html:2431-2553 (ver `core/perfilMedico.ts`
 * para la decisión de duplicar en vez de reusar el de `apps/directorio`).
 */
import { computed, watch } from 'vue'
import { fecha, cuandoRelativo } from '@redmedica/date-utils'
import Icon from '../core/Icon.vue'
import EstrellasDe from './EstrellasDe.vue'
import { iniciales } from '../core/iniciales'
import { usePerfilMedico } from '../core/perfilMedico'
import { useAgendarTelemedicina } from '../core/agendarTelemedicina'
import { useMostrarAgenda } from '../core/mostrarAgenda'
import AgendarCalendario from './AgendarCalendario.vue'
import { usePrevision } from '../core/prevision'

const { abiertoId, perfil, cargando, error, cerrar } = usePerfilMedico()
const { abrir: abrirAgenda } = useAgendarTelemedicina()
const { mostrandoAgenda } = useMostrarAgenda()

/** El precio de la consulta con la previsión del paciente (la misma regla que aplica la reserva). */
const { mia, cargar: cargarPrevision, cargarTarifas, textoTarifa } = usePrevision()
const tarifa = computed(() => (abiertoId.value ? textoTarifa(abiertoId.value) : null))
watch(
  () => [abiertoId.value, mia.value],
  async () => {
    if (!abiertoId.value) return
    await cargarPrevision()
    await cargarTarifas([abiertoId.value])
  },
  { immediate: true }
)

function onCerrar(): void {
  cerrar()
}

async function onAgendar(): Promise<void> {
  if (!abiertoId.value) return
  mostrandoAgenda.value = true
  await abrirAgenda(abiertoId.value)
}

/** Igual a `resumenPuntaje()` de portal.html:2402-2427 — reparto de estrellas al estilo Google. */
const reparto = computed(() => {
  const total = perfil.value?.cuantas_opiniones || 0
  if (!total) return null
  const rep = perfil.value?.reparto || [0, 0, 0, 0, 0]
  return rep.map((c, i) => ({ estrellas: 5 - i, pct: total ? Math.round((c / total) * 100) : 0, cuantas: c }))
})
</script>

<template>
  <div class="ov-fondo" v-if="abiertoId" @click.self="onCerrar">
    <div class="ov-caja">
      <div v-if="cargando" class="cargando">Cargando perfil…</div>
      <div v-else-if="error">
        <div class="aviso err">{{ error }}</div>
        <button class="btn btn-fant btn-full mt-70" @click="onCerrar">Cerrar</button>
      </div>
      <template v-else-if="perfil">
        <div class="pm-cab">
          <div class="av-med pm-av">
            <img v-if="perfil.foto" :src="perfil.foto" alt="" />
            <template v-else>{{ iniciales(perfil.nombre) }}</template>
          </div>
          <div class="crece">
            <div class="pm-nombre">{{ perfil.nombre }}</div>
            <div class="t-verde-2 fw6 fs-90">{{ perfil.especialidad || '' }}</div>
            <div class="t-tenue fs-80">{{ perfil.clinica || '' }}{{ perfil.ciudad ? ' · ' + perfil.ciudad : '' }}</div>
            <div class="pm-puntaje" v-if="perfil.puntaje">
              <span class="pm-estrellas"><EstrellasDe :puntaje="perfil.puntaje" /></span>
              <span class="pm-nota">{{ String(perfil.puntaje).replace('.', ',') }}</span>
              <span class="t-tenue">({{ perfil.cuantas_opiniones }})</span>
            </div>
          </div>
        </div>

        <p class="pm-bio" v-if="perfil.bio">{{ perfil.bio }}</p>

        <div class="card">
          <div class="dato-grid">
            <div v-if="perfil.registro" class="dato"><dt>Registro</dt><dd class="fs-85">{{ perfil.registro }}</dd></div>
            <div v-if="perfil.anios_experiencia" class="dato"><dt>Experiencia</dt><dd>{{ perfil.anios_experiencia }} años</dd></div>
            <div v-if="tarifa?.monto || perfil.precio" class="dato">
              <dt>Consulta</dt>
              <dd>{{ tarifa?.monto || `${perfil.moneda} ${perfil.precio}` }}<span class="pm-tarifa-et" v-if="tarifa">{{ tarifa.etiqueta }}</span></dd>
            </div>
            <div v-if="(perfil.idiomas || []).length" class="dato"><dt>Atiende en</dt><dd class="fs-85">{{ perfil.idiomas!.join(', ') }}</dd></div>
          </div>
        </div>

        <template v-if="(perfil.sedes || []).length">
          <div class="sec-tit">Dónde atiende</div>
          <div v-for="(s, i) in perfil.sedes" :key="i" class="item pm-sede">
            <span class="fijo"><Icon :name="s.online ? 'pantalla' : 'lugar'" :size="17" /></span>
            <div class="crece">
              <div class="fw6 fs-88">{{ s.nombre || '' }}</div>
              <div class="fs-82 t-gris" v-if="s.direccion">{{ s.direccion }}</div>
              <div class="fs-78 t-tenue" v-if="s.ciudad">{{ s.ciudad }}</div>
              <div class="fs-78 t-tenue" v-if="s.telefono">{{ s.telefono }}</div>
              <a class="fs-78 t-verde fw6" v-if="s.mapa" :href="s.mapa" target="_blank" rel="noopener">Ver en el mapa ›</a>
              <div class="pm-presencial" v-if="!s.online">Presencial · se pide por teléfono</div>
            </div>
            <div class="fijo fw7 fs-86" v-if="s.precio">{{ s.moneda || 'USD' }} {{ s.precio }}</div>
          </div>
        </template>

        <template v-if="(perfil.experiencia || []).length">
          <div class="sec-tit">Experiencia</div>
          <div v-for="(x, i) in perfil.experiencia" :key="i" class="item pm-item">
            <div class="fw6 fs-88">{{ x.cargo }}</div>
            <div class="fs-82 t-gris">{{ x.lugar }}{{ x.tipo ? ' · ' + x.tipo : '' }}</div>
            <div class="pm-fechas" v-if="x.desde || x.hasta || x.lugar_fisico">
              {{ [x.desde, x.hasta].filter(Boolean).join(' – ') }}{{ (x.desde || x.hasta) && x.lugar_fisico ? ' · ' : '' }}{{ x.lugar_fisico || '' }}
            </div>
            <p class="pm-detalle" v-if="x.detalle">{{ x.detalle }}</p>
          </div>
        </template>

        <template v-if="(perfil.formacion || []).length">
          <div class="sec-tit">Formación</div>
          <div v-for="(f, i) in perfil.formacion" :key="i" class="item pm-item">
            <div class="fw6 fs-88">{{ f.titulo || '' }}</div>
            <div class="fs-78 t-gris">{{ f.institucion || '' }}{{ f.anio ? ' · ' + f.anio : '' }}</div>
          </div>
        </template>

        <template v-if="(perfil.galeria || []).length">
          <div class="sec-tit">Su consultorio</div>
          <div class="galeria">
            <template v-for="(m, i) in perfil.galeria" :key="i">
              <video v-if="m.tipo === 'video'" :src="m.url" controls preload="metadata" :poster="m.miniatura"></video>
              <img v-else :src="m.url" alt="" loading="lazy" />
            </template>
          </div>
        </template>

        <template v-if="(perfil.publicaciones || []).length">
          <div class="sec-tit">Lo que escribió</div>
          <div v-for="(pb, i) in perfil.publicaciones" :key="i" class="item">
            <div class="pm-pub-tit" v-if="pb.titulo">{{ pb.titulo }}</div>
            <p class="pm-pub-txt">{{ pb.texto }}{{ pb.texto.length >= 320 ? '…' : '' }}</p>
            <div v-if="(pb.media || []).length" class="galeria mt-50">
              <template v-for="(m, j) in pb.media!.slice(0, 3)" :key="j">
                <video v-if="m.tipo === 'video'" :src="m.url" preload="metadata"></video>
                <img v-else :src="m.url" alt="" loading="lazy" />
              </template>
            </div>
            <div class="pm-pub-cuando">{{ cuandoRelativo(pb.cuando) }}</div>
          </div>
        </template>

        <div v-if="reparto" class="card pm-resumen">
          <div class="centro fijo">
            <div class="pm-res-nota">
              {{ String(perfil.puntaje || '—').replace('.', ',') }}
            </div>
            <div class="pm-res-estrellas"><EstrellasDe :puntaje="perfil.puntaje" /></div>
            <div class="fs-72 t-tenue">{{ perfil.cuantas_opiniones }} {{ perfil.cuantas_opiniones === 1 ? 'opinión' : 'opiniones' }}</div>
          </div>
          <div class="crece">
            <div class="pm-barra-fila" v-for="b in reparto" :key="b.estrellas">
              <span class="pm-barra-n">{{ b.estrellas }}</span>
              <div class="pm-barra">
                <div :style="{ width: b.pct + '%', height: '100%', background: 'var(--oro, #96660c)' }"></div>
              </div>
              <span class="pm-barra-cant">{{ b.cuantas }}</span>
            </div>
          </div>
        </div>

        <template v-if="(perfil.opiniones || []).length">
          <div class="sec-tit">Lo que dicen sus pacientes <span class="fw5 t-tenue">· {{ perfil.cuantas_opiniones }}</span></div>
          <div class="card opiniones">
            <div v-for="(o, i) in perfil.opiniones" :key="i" class="item">
              <div class="cab"><strong>{{ o.de }}</strong><span class="fecha">{{ o.cuando ? fecha(o.cuando) : '' }}</span></div>
              <div class="pm-op-estrellas">
                {{ '★'.repeat(o.puntaje) }}<span class="t-tenue">{{ '☆'.repeat(5 - o.puntaje) }}</span>
              </div>
              <p v-if="o.texto">{{ o.texto }}</p>
              <p class="pm-op-resp" v-if="o.respuesta"><b>Respuesta:</b> {{ o.respuesta }}</p>
            </div>
          </div>
          <p v-if="perfil.opiniones!.length > 3" class="pm-op-mas">
            Deslizá dentro del recuadro para ver el resto
          </p>
        </template>
        <p class="pm-sin-op" v-else>
          Todavía no tiene opiniones. Solo opinan pacientes que se atendieron con él.
        </p>

        <div class="mt-90">
          <p v-if="perfil.en_directorio === false" class="aviso info fs-80 m-0">
            Lo ves porque te atendió. Para una nueva hora con este médico, pedile un control desde el Chat o llamá a la clínica.
          </p>
          <template v-else>
            <AgendarCalendario v-if="mostrandoAgenda" />
            <button v-else class="btn btn-full" @click="onAgendar"><Icon name="agenda" :size="18" className="sm" /> Agendar una hora</button>
          </template>
        </div>
        <button class="btn btn-fant btn-full mt-50" @click="onCerrar">Volver</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pm-cab{display:flex;gap:.9rem;align-items:center;margin-bottom:.9rem}
.pm-av{width:74px;height:74px;flex:0 0 74px;font-size:1.4rem}
.pm-nombre{font-family:var(--display);font-size:1.2rem;font-weight:700}
.pm-puntaje{font-size:.85rem;margin-top:.2rem}
.pm-estrellas{color:var(--oro, #96660c);letter-spacing:.04em}
.pm-nota{font-weight:700;margin-left:.25rem}
.pm-bio{font-size:.88rem;color:var(--gris);margin-bottom:.9rem}
.pm-tarifa-et{display:block;font-size:.72rem;color:var(--gris-2);font-weight:500}
.pm-sede{display:flex;gap:.5rem;align-items:flex-start}
.pm-presencial{font-size:.74rem;color:var(--gris-2);margin-top:.2rem}
.pm-item{padding:.6rem .8rem}
.pm-fechas{font-size:.76rem;color:var(--gris-2)}
.pm-detalle{font-size:.82rem;color:var(--gris);margin-top:.25rem}
.pm-pub-tit{font-weight:700;font-size:.92rem;margin-bottom:.25rem}
.pm-pub-txt{font-size:.86rem;line-height:1.55}
.pm-pub-cuando{font-size:.73rem;color:var(--gris-2);margin-top:.4rem}
.pm-resumen{display:flex;gap:1rem;align-items:center}
.pm-res-nota{font-family:var(--display);font-size:2.4rem;line-height:1;font-weight:700}
.pm-res-estrellas{color:var(--oro, #96660c);font-size:.95rem;letter-spacing:.05em;margin:.2rem 0}
.pm-barra-fila{display:flex;align-items:center;gap:.5rem;margin-bottom:.22rem}
.pm-barra-n{font-size:.75rem;color:var(--gris-2);width:.7rem;text-align:right}
.pm-barra{flex:1;height:8px;border-radius:4px;background:var(--linea);overflow:hidden}
.pm-barra-cant{font-size:.72rem;color:var(--gris-2);width:1.8rem}
.pm-op-estrellas{color:var(--oro, #96660c);font-size:.9rem;letter-spacing:.06em;margin:.15rem 0 .3rem}
.pm-op-resp{border-left:3px solid var(--verde);padding-left:.6rem;margin-top:.4rem}
.pm-op-mas{font-size:.72rem;color:var(--gris-2);text-align:center;margin:.35rem 0 0}
.pm-sin-op{font-size:.8rem;color:var(--gris-2);text-align:center;margin:.8rem 0}
</style>
