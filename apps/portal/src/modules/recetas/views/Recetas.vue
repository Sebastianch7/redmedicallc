<script setup lang="ts">
/**
 * Igual a `vistaRecetas()` de portal.html:1762-1787. Recetas y órdenes ya
 * vienen en `E.datos` (`portal_bundle`, cargado por `core/useFicha.ts`);
 * los certificados se cargan aparte, con su propio RPC (`useCertificados`).
 *
 * **Bug encontrado en el original, corregido acá (mismo patrón que en
 * `ficha`/`resultados`):** los 3 estados vacíos de esta vista arman el
 * ícono con `'...${ico(...)}...'` en un string de comillas simples — el
 * `${...}` nunca se interpola, así que se ve el texto literal en vez del
 * ícono. Se corrigió para mostrar el ícono real, como en el resto de la app.
 */
import { computed, onMounted } from 'vue'
import { nombreExamen, nombreMedicamento } from '../../../core/itemsDocumento'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { useEstadoPortal } from '../../../core/estado'
import { imprimirEnPapel } from '../../../core/imprimir'
import { useCertificados, CERT_TIPO } from '../composables/useCertificados'
import { recetaOrdenHtml, certificadoHtml } from '../imprimir'

const { datos } = useEstadoPortal()
const { cargando, error, certificados, cargar } = useCertificados()

const d = computed(() => datos.value!)

function descargarReceta(i: number): void {
  imprimirEnPapel(recetaOrdenHtml('receta', d.value.clinica, d.value.paciente, d.value.recetas[i]))
}
function descargarOrden(i: number): void {
  imprimirEnPapel(recetaOrdenHtml('orden', d.value.clinica, d.value.paciente, d.value.ordenes[i]))
}
function descargarCertificado(i: number): void {
  imprimirEnPapel(certificadoHtml(d.value.clinica, d.value.paciente, certificados.value[i]))
}

onMounted(cargar)
</script>

<template>
  <div class="aviso warn">
    Las copias llevan la marca <b>COPIA · REIMPRESIÓN</b> con la fecha original. No son válidas para medicamentos
    controlados.
  </div>

  <!-- Desde 1024px, recetas y órdenes lado a lado; los certificados siguen abajo a todo el ancho. -->
  <div class="dos-col">
    <div class="col">
      <div class="sec-tit">Recetas</div>
      <div class="card">
        <h3><Icon name="receta" :size="18" className="sm" /> Mis recetas <span class="n">{{ d.recetas.length }}</span></h3>
        <template v-if="d.recetas.length">
          <div v-for="(r, i) in d.recetas" :key="i" class="item">
            <div class="cab"><strong>{{ r.medico || 'Profesional' }}</strong><span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(r.fecha) }}</span></div>
            <p>{{ (r.items || []).map(nombreMedicamento).filter(Boolean).join(' · ') }}</p>
            <div class="acciones">
              <button class="btn btn-sec btn-sm no-imp" @click="descargarReceta(i)">
                <Icon name="bajar" :size="18" className="sm" /> Descargar
              </button>
            </div>
          </div>
        </template>
        <div v-else class="vacio"><span class="ic"><Icon name="receta" :size="30" /></span>Sin recetas en este período.</div>
    </div>
    </div>
    <div class="col">
      <div class="sec-tit">Órdenes de examen</div>
      <div class="card">
        <h3><Icon name="lab" :size="18" className="sm" /> Mis órdenes <span class="n">{{ d.ordenes.length }}</span></h3>
        <template v-if="d.ordenes.length">
          <div v-for="(o, i) in d.ordenes" :key="i" class="item">
            <div class="cab"><strong>{{ o.medico || 'Profesional' }}</strong><span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(o.fecha) }}</span></div>
            <p>{{ (o.items || []).map(nombreExamen).filter(Boolean).join(' · ') }}</p>
            <div class="acciones">
              <button class="btn btn-sec btn-sm no-imp" @click="descargarOrden(i)">
                <Icon name="bajar" :size="18" className="sm" /> Descargar
              </button>
            </div>
          </div>
        </template>
        <div v-else class="vacio"><span class="ic"><Icon name="factura" :size="30" /></span>Sin órdenes en este período.</div>
    </div>
    </div>
  </div>

  <div class="sec-tit">Certificados</div>
  <div class="card">
    <div v-if="cargando" class="cargando">Cargando…</div>
    <div v-else-if="error" class="aviso err">{{ error }}</div>
    <template v-else>
      <h3><Icon name="receta" :size="18" className="sm" /> Mis certificados <span class="n">{{ certificados.length }}</span></h3>
      <template v-if="certificados.length">
        <div v-for="(c, i) in certificados" :key="i" class="item">
          <div class="cab">
            <strong>{{ CERT_TIPO[c.tipo] || 'Certificado' }}</strong>
            <span class="et2">Folio {{ c.folio }}</span>
            <span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(c.fecha) }}</span>
          </div>
          <p>{{ (c.texto || '').slice(0, 140) }}{{ (c.texto || '').length > 140 ? '…' : '' }}</p>
          <div class="acciones">
            <button class="btn btn-sec btn-sm no-imp" @click="descargarCertificado(i)">
              <Icon name="bajar" :size="18" className="sm" /> Descargar
            </button>
          </div>
        </div>
      </template>
      <div v-else class="vacio"><span class="ic"><Icon name="documento" :size="30" /></span>Todavía no tenés certificados emitidos.</div>
    </template>
  </div>
</template>
