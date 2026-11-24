// deno test supabase/functions/tasa-bcv/bcv_test.ts
import { assertEquals } from 'jsr:@std/assert@1'
import { esCreible, leerDolarApi, leerPortadaBcv, numeroVenezolano } from './bcv.ts'

// Recorte real de la portada de bcv.org.ve (2026-10-22): primero el euro, después el dólar.
const PORTADA = `
<div id="euro" class="col-sm-12 col-xs-12 "><div class="field-content"><div class="row recuadrotsmc">
  <div class="col-sm-6 col-xs-6 centrado textp"> <strong class="strong-tb">1.032,41610000</strong>  </div></div></div></div>
          <div id="dolar" class="col-sm-12 col-xs-12 ">
  <div class="field-content">
      <div class="row recuadrotsmc">
      <div class="col-sm-6 col-xs-6">
        <img src="/sites/default/files/dollar-04_2.png" class="icono_bss_blanco1">
              <span> USD</span>   </div>
                         <div class="col-sm-6 col-xs-6 centrado textp"> <strong class="strong-tb">886,22710000</strong>  </div>
          </div>
        </div>
</div>
          <div class="pull-right dinpro center">
Fecha Valor: <span class="date-display-single" property="dc:date" datatype="xsd:dateTime" content="2026-10-23T00:00:00-04:00">Viernes, 23 Octubre  2026</span>`

Deno.test('número con coma decimal y punto de miles', () => {
  assertEquals(numeroVenezolano('886,22710000'), 886.2271)
  assertEquals(numeroVenezolano('1.032,41610000'), 1032.4161)
})

Deno.test('portada del BCV: toma el dólar (no el euro) y la fecha valor', () => {
  assertEquals(leerPortadaBcv(PORTADA), { tasa: 886.2271, fecha: '2026-10-23', fuente: 'bcv.org.ve' })
})

Deno.test('portada con otro formato: null (no inventa una tasa)', () => {
  assertEquals(leerPortadaBcv('<html>mantenimiento</html>'), null)
})

Deno.test('respaldo dolarapi: solo la oficial', () => {
  assertEquals(leerDolarApi({ fuente: 'oficial', promedio: 884.7496, fechaActualizacion: '2026-10-22T00:00:00-04:00' }),
    { tasa: 884.7496, fecha: '2026-10-22', fuente: 've.dolarapi.com' })
  assertEquals(leerDolarApi({ fuente: 'paralelo', promedio: 1200, fechaActualizacion: '2026-10-22T00:00:00-04:00' }), null)
})

Deno.test('freno: más de 30% de salto no es creíble', () => {
  assertEquals(esCreible(886, null), true)
  assertEquals(esCreible(886, 880), true)
  assertEquals(esCreible(88.6, 880), false)
  assertEquals(esCreible(1300, 880), false)
})
