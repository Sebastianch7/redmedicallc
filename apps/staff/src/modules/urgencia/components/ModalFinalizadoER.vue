<script setup lang="ts">
/**
 * Modal post-"Fin Consulta" — igual a `modal2()` de `finalizeER()`
 * (index.html:7870-7878). Cerrarlo (la `×` o "Cerrar sin imprimir") también
 * cierra la ficha entera y vuelve al tablero, igual que `closeModal2();
 * closeERFicha()` en el original — "Imprimir..." en cambio deja todo abierto,
 * para poder imprimir más de una vez si hace falta.
 */
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { useFichaER } from '../composables/useFichaER'
import { useImpresionER } from '../composables/useImpresionER'

const { visita, cerrar } = useFichaER()
const { modalFinalizadoAbierto, cerrarModalFinalizado, imprimirAltaCompleta } = useImpresionER()
const { toast } = useNotify()

async function onCerrar(): Promise<void> {
  cerrarModalFinalizado()
  await cerrar()
}

async function onImprimir(): Promise<void> {
  if (!visita.value) return
  const ok = await imprimirAltaCompleta(visita.value.id)
  if (!ok) toast('No se pudo cargar la atención', 'err')
}
</script>

<template>
  <Modal :open="modalFinalizadoAbierto" title="✓ Atención finalizada" @update:open="onCerrar">
    <div class="u-centro">
      <div class="fin-icono"><Icon name="imprimir" :size="44" /></div>
      <p class="fin-texto">Se imprimen juntos, en hojas separadas:<br /><b>Epicrisis</b> · <b>Tratamiento</b> · <b>Récipe médico</b></p>
      <button class="btn btn-primary fin-btn-imprimir" @click="onImprimir"><Icon name="imprimir" :size="16" /> Imprimir epicrisis + tratamiento + receta</button>
      <button class="btn btn-ghost u-ancho u-mt-10" @click="onCerrar">Cerrar sin imprimir</button>
    </div>
  </Modal>
</template>

<style scoped>
.fin-icono{color:var(--primary);margin:6px 0 10px}
.fin-texto{color:var(--ink-soft);margin-bottom:20px;font-size:14.5px}
.fin-btn-imprimir{width:100%;padding:14px;font-size:15px;font-weight:700}
</style>
