<script setup lang="ts">
/** Montar una sola vez por app (p. ej. en App.vue). Ver `useNotify().toast()`. */
import { notifyPausa, notifyState } from './useNotify'

function onAccion(): void {
  const a = notifyState.accion
  notifyPausa.cerrar()
  a?.alHacer()
}
</script>

<template>
  <div class="rm-toast-zona" aria-live="polite">
    <Transition name="rm-toast">
      <div
        v-if="notifyState.visible"
        :key="notifyState.id"
        class="rm-toast"
        :class="['rm-toast--' + notifyState.type, { 'rm-toast--accion': notifyState.accion }]"
        role="status"
        @mouseenter="notifyPausa.pausar"
        @mouseleave="notifyPausa.seguir"
      >
        <span class="rm-toast-punto" aria-hidden="true"></span>
        <span class="rm-toast-texto">{{ notifyState.message }}</span>
        <button v-if="notifyState.accion" type="button" class="rm-toast-btn" @click="onAccion">{{ notifyState.accion.texto }}</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* Mismo lugar que #toast en index.html:375-379; cada app puede subirlo por encima de su barra inferior (--rm-toast-bottom). */
.rm-toast-zona {
  position: fixed;
  bottom: var(--rm-toast-bottom, 22px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  width: max-content;
  max-width: min(560px, calc(100vw - 32px));
  pointer-events: none;
}
.rm-toast {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--ink);
  color: #fff;
  padding: 11px 16px;
  border-radius: 12px;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.4;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.22), 0 2px 6px rgba(15, 23, 42, 0.12);
  pointer-events: auto;
}
.rm-toast-texto {
  min-width: 0;
  overflow-wrap: anywhere;
}
.rm-toast-punto {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #7dd3fc;
}
.rm-toast--ok .rm-toast-punto {
  background: #4ade80;
}
.rm-toast--warn .rm-toast-punto {
  background: #fbbf24;
}
.rm-toast--err {
  background: var(--danger);
}
.rm-toast--err .rm-toast-punto {
  background: #fff;
}
.rm-toast-btn {
  flex: none;
  margin-left: 4px;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 8px;
  padding: 5px 11px;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
  transition: background 0.15s;
}
.rm-toast-btn:hover,
.rm-toast-btn:focus-visible {
  background: rgba(255, 255, 255, 0.26);
}

.rm-toast-enter-active {
  transition: opacity 0.22s ease-out, transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1.2);
}
.rm-toast-leave-active {
  transition: opacity 0.18s ease-in, transform 0.18s ease-in;
}
.rm-toast-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}
.rm-toast-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
@media (prefers-reduced-motion: reduce) {
  .rm-toast-enter-active,
  .rm-toast-leave-active {
    transition: opacity 0.15s;
  }
  .rm-toast-enter-from,
  .rm-toast-leave-to {
    transform: none;
  }
}
</style>
