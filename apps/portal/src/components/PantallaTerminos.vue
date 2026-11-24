<script setup lang="ts">
/**
 * Igual a `pantallaTerminos()` de portal.html:778-809. El original reemplaza
 * todo `document.body`; acá se logra el mismo efecto visual (tapa cualquier
 * otra pantalla) con un overlay a pantalla completa.
 */
import { ref } from 'vue'
import { useArranque } from '../core/useArranque'
import { terminosAHtml } from '../core/textoATexto'

const { terminos, aceptarTerminos, salirApp } = useArranque()

const leido = ref(false)
const guardando = ref(false)
const error = ref<string | null>(null)

async function onAceptar(): Promise<void> {
  if (!terminos.value) return
  guardando.value = true
  error.value = null
  const r = await aceptarTerminos(terminos.value.version)
  if (!r.ok) {
    error.value = r.error ?? 'No pudimos guardar tu aceptación.'
    guardando.value = false
  }
  // si r.ok, aceptarTerminos() ya hizo location.reload()
}
</script>

<template>
  <div class="term-fondo">
    <div class="term-hoja">
      <div class="term-cab">
        <div class="term-marca">RedMédica</div>
        <h1 class="term-tit">{{ terminos?.titulo || 'Términos' }}</h1>
      </div>
      <div class="term-texto" v-html="terminosAHtml(terminos?.contenido)"></div>
      <div class="term-pie">
        <div v-if="error" class="aviso err">{{ error }}</div>
        <label class="term-acepto">
          <input v-model="leido" type="checkbox" class="term-check" />
          <span>Leí y entiendo cómo se trata mi información.</span>
        </label>
        <button
          :disabled="!leido || guardando"
          :style="{ opacity: leido ? 1 : 0.45 }"
          class="term-aceptar"
          @click="onAceptar"
        >
          {{ guardando ? 'Guardando…' : 'Aceptar y entrar' }}
        </button>
        <button
          class="term-salir"
          @click="salirApp"
        >
          No acepto — salir
        </button>
        <div class="term-ver">Versión {{ terminos?.version }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.term-fondo{position:fixed;inset:0;z-index:100;min-height:100dvh;background:var(--fondo);overflow-y:auto;font-family:var(--font-ui)}
.term-hoja{max-width:640px;margin:0 auto;background:var(--blanco);min-height:100dvh;box-shadow:var(--shadow)}
.term-cab{background:var(--verde);color:var(--blanco);padding:26px 22px;font-family:var(--font-display)}
.term-marca{font-size:12px;letter-spacing:.09em;text-transform:uppercase;opacity:.85}
.term-tit{margin:6px 0 0}
.term-texto{padding:22px;color:var(--texto);font-size:14.5px}
.term-pie{position:sticky;bottom:0;background:var(--blanco);border-top:1px solid var(--linea);padding:16px 22px 22px}
.term-acepto{display:flex;gap:10px;align-items:flex-start;font-size:14px;margin-bottom:14px;cursor:pointer}
.term-check{margin-top:3px;width:18px;height:18px}
.term-aceptar{width:100%;background:var(--verde);color:var(--blanco);border:none;padding:14px;border-radius:var(--r-sm);font-weight:700;font-size:15px;font-family:var(--font-display);cursor:pointer}
.term-salir{width:100%;background:none;border:none;color:var(--gris);padding:12px;margin-top:6px;font-size:13.5px;cursor:pointer}
.term-ver{font-size:11.5px;color:var(--gris-2);text-align:center;margin-top:8px}
</style>
