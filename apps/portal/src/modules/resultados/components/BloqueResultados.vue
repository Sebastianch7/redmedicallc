<script setup lang="ts">
/**
 * Un bloque de resultados (laboratorio o imágenes) — igual a la función
 * `bloque(t,ic,l)` de `vistaResultados()`, portal.html:1742-1753.
 *
 * **Bug encontrado en el original, corregido acá:** el encabezado usa
 * `${ic} ${t}` con `ic` como el NOMBRE del ícono en texto plano (`'lab'`/
 * `'imagen'`), no como el ícono ya renderizado — a diferencia del estado
 * vacío de la misma función, que sí llama a `ico(ic,30)` correctamente. El
 * título de la tarjeta terminaba mostrando el texto "lab"/"imagen" en vez
 * de un ícono. No es una decisión de diseño (compárese con `vistaFicha()`,
 * que sí usa el ícono real en su encabezado) — se corrigió para ser
 * consistente con el resto de la app.
 */
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import type { ResultadoExamen, ValorExamen } from '../../../core/estado'

defineProps<{ titulo: string; icono: string; items: ResultadoExamen[] }>()

/** "70 – 99", "hasta 199", "desde 40" o "" según los límites que tenga el rango. */
function rango(v: ValorExamen): string {
  if (v.ref_min != null && v.ref_max != null) return `${v.ref_min} – ${v.ref_max}`
  if (v.ref_max != null) return `hasta ${v.ref_max}`
  if (v.ref_min != null) return `desde ${v.ref_min}`
  return ''
}

const MARCA: Partial<Record<ValorExamen['estado'], string>> = { bajo: 'Bajo', alto: 'Alto' }

function abrirArchivo(url: string): void {
  window.open(url, '_blank', 'noopener')
}
</script>

<template>
  <div class="sec-tit">{{ titulo }}</div>
  <div class="card">
    <h3><Icon :name="icono" :size="18" className="sm" /> {{ titulo }} <span class="n">{{ items.length }}</span></h3>
    <template v-if="items.length">
      <div v-for="(r, i) in items" :key="i" class="item">
        <div class="cab">
          <strong>{{ r.nombre }}</strong>
          <span class="et2" :class="r.estado === 'resultado' ? 'ok' : 'esp'">{{ r.estado === 'resultado' ? 'Listo' : 'En proceso' }}</span>
          <span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(r.fecha) }}</span>
        </div>
        <table v-if="r.valores?.length" class="valores">
          <thead>
            <tr><th>Examen</th><th>Resultado</th><th>Referencia</th></tr>
          </thead>
          <tbody>
            <tr v-for="(v, j) in r.valores" :key="j" :class="v.estado">
              <td>{{ v.analito }}</td>
              <td>
                <b>{{ v.valor }}</b> {{ v.unidad || '' }}
                <span v-if="MARCA[v.estado]" class="marca">{{ MARCA[v.estado] }}</span>
              </td>
              <td class="ref">{{ rango(v) }} {{ rango(v) && v.unidad ? v.unidad : '' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="r.valores?.some((v) => v.estado === 'bajo' || v.estado === 'alto')" class="nota-valores">
          Un valor fuera de la referencia no siempre es un problema: conversalo con tu médico.
        </p>
        <p v-if="r.informe">{{ r.informe }}</p>
        <div v-if="r.archivo" class="acciones">
          <button class="btn btn-ter btn-sm no-imp" @click="abrirArchivo(r.archivo)">Ver archivo</button>
        </div>
      </div>
    </template>
    <div v-else class="vacio"><span class="ic"><Icon :name="icono" :size="30" /></span>Sin resultados en este período.</div>
  </div>
</template>

<style scoped>
.valores {
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0 4px;
  font-size: 13.5px;
}
.valores th {
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  opacity: 0.7;
  padding: 4px 6px;
  border-bottom: 1px solid currentColor;
  border-color: rgba(127, 127, 127, 0.3);
}
.valores td {
  padding: 5px 6px;
  border-bottom: 1px solid rgba(127, 127, 127, 0.15);
  vertical-align: top;
}
.valores .ref {
  opacity: 0.75;
  white-space: nowrap;
}
.marca {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 7px;
  border-radius: 9px;
  font-size: 11.5px;
  font-weight: 700;
}
.alto .marca {
  background: #fdeaea;
  color: #a01c1c;
}
.bajo .marca {
  background: #fff4d6;
  color: #8a5300;
}
.nota-valores {
  font-size: 12.5px;
  opacity: 0.8;
}
</style>
