<script setup lang="ts">
/**
 * Reemplaza el boilerplate repetido de overlay/backdrop/click-afuera-cierra
 * que hoy se copia en cada modal: `modal()`/`modal2()` (index.html, variant
 * "dialog") y `abrirCuenta/abrirDescarga/abrirPago/verPerfilMedico`
 * (portal.html, variant "sheet" — bottom sheet mobile).
 */
import { onBeforeUnmount, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    variant?: 'dialog' | 'sheet'
    title?: string
    size?: 'md' | 'lg' | 'xl'
    full?: boolean
    closeOnBackdrop?: boolean
    /** Igual al `style="flex-wrap:wrap"` que index.html pone a mano en el `.modal-foot` de los modales con muchos botones en el pie (p. ej. la cita del calendario, index.html:3120). */
    footerWrap?: boolean
  }>(),
  {
    variant: 'dialog',
    size: 'md',
    full: false,
    closeOnBackdrop: true,
    footerWrap: false,
  }
)

const emit = defineEmits<{ 'update:open': [value: boolean]; close: [] }>()

function close() {
  emit('update:open', false)
  emit('close')
}

function onBackdrop(e: MouseEvent) {
  if (props.closeOnBackdrop && e.target === e.currentTarget) close()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) close()
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
  },
  { immediate: true }
)

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="rm-modal-overlay"
      :class="[`rm-modal-overlay--${variant}`, { 'rm-modal-overlay--full': full }]"
      @mousedown="onBackdrop"
    >
      <div
        class="rm-modal"
        :class="[`rm-modal--${variant}`, `rm-modal--${size}`, { 'rm-modal--full': full }]"
      >
        <div v-if="variant === 'sheet'" class="rm-modal-sheet-handle" aria-hidden="true" />
        <div v-if="title || $slots.header" class="rm-modal-head">
          <slot name="header">
            <h2>{{ title }}</h2>
          </slot>
          <button type="button" class="rm-modal-close" aria-label="Cerrar" @click="close">×</button>
        </div>
        <div class="rm-modal-body"><slot /></div>
        <div v-if="$slots.footer" class="rm-modal-foot" :class="{ 'rm-modal-foot--wrap': footerWrap }"><slot name="footer" /></div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* variant="dialog" — igual a .overlay/.modal/.modal-head/.modal-body/.modal-foot/.close-x (index.html:344-357) */
.rm-modal-overlay--dialog {
  position: fixed;
  inset: 0;
  background: rgba(22, 36, 43, 0.42);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 30px 16px;
  z-index: 50;
  overflow: auto;
}
.rm-modal-overlay--dialog.rm-modal-overlay--full {
  padding: 0;
  align-items: stretch;
  overflow: hidden;
}
.rm-modal--dialog {
  background: var(--surface);
  border-radius: var(--radius);
  box-shadow: var(--shadow-lg);
  width: 100%;
  max-width: 460px;
  margin: auto;
}
.rm-modal--dialog.rm-modal--lg {
  max-width: 560px;
}
.rm-modal--dialog.rm-modal--xl {
  max-width: 780px;
}
.rm-modal--dialog.rm-modal--full {
  max-width: none;
  width: 100%;
  height: 100vh;
  border-radius: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
}
.rm-modal--dialog .rm-modal-body {
  padding: 20px 22px;
  max-height: 66vh;
  overflow: auto;
}
.rm-modal--dialog.rm-modal--full .rm-modal-body {
  max-height: none;
  flex: 1;
  overflow: auto;
}
.rm-modal--dialog .rm-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border);
}
.rm-modal--dialog .rm-modal-head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.rm-modal--dialog .rm-modal-foot {
  display: flex;
  gap: 9px;
  padding: 16px 22px;
  border-top: 1px solid var(--border);
  align-items: center;
}
.rm-modal--dialog .rm-modal-foot--wrap {
  flex-wrap: wrap;
}

/* variant="sheet" — igual al patrón bottom-sheet de portal.html
   (abrirCuenta/abrirDescarga/abrirPago/verPerfilMedico) */
.rm-modal-overlay--sheet {
  position: fixed;
  inset: 0;
  background: rgba(22, 26, 23, 0.5);
  z-index: 60;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.rm-modal--sheet {
  background: var(--surface);
  border-radius: 20px 20px 0 0;
  width: 100%;
  max-width: 560px;
  padding: 1.2rem 1.1rem calc(env(safe-area-inset-bottom) + 1.2rem);
}
.rm-modal--sheet .rm-modal-body {
  max-height: 80vh;
  overflow: auto;
}
.rm-modal--sheet .rm-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.9rem;
}
.rm-modal-sheet-handle {
  width: 38px;
  height: 4px;
  border-radius: 2px;
  background: var(--border-strong);
  margin: 0 auto 0.9rem;
}

.rm-modal-close {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--ink-faint);
  font-size: 20px;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.rm-modal-close:hover {
  background: var(--surface-2);
  color: var(--ink);
}
</style>
