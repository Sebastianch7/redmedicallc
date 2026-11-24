<script setup lang="ts">
/**
 * Igual a `pantallaEsPersonal()` de portal.html:839-861. El enlace a la
 * plataforma de staff apunta a `STAFF_URL` de `@redmedica/supabase-client`
 * (`VITE_STAFF_URL`; docker-compose.yml la fija en el puerto local de `apps/staff`).
 */
import { STAFF_URL } from '@redmedica/supabase-client'
import { useArranque } from '../core/useArranque'

const { clinicaPersonal, salirApp } = useArranque()
</script>

<template>
  <div class="personal-fondo">
    <div class="personal-caja">
      <div class="personal-ico">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 21V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v15" />
          <path d="M2 21h20" />
          <path d="M12 8v5M9.5 10.5h5" />
          <path d="M9 21v-4h6v4" />
        </svg>
      </div>
      <h1 class="personal-tit">Esta es la app de los pacientes</h1>
      <p class="personal-texto">
        Tu cuenta es del personal de <b>{{ clinicaPersonal || 'la clínica' }}</b>. Para ver la agenda, atender y
        administrar, entrá por la plataforma.
      </p>
      <div class="personal-acciones">
        <a
          :href="STAFF_URL"
          class="personal-ir"
          >Ir a la plataforma</a
        >
        <button
          class="personal-salir"
          @click="salirApp"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.personal-fondo{position:fixed;inset:0;z-index:100;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--fondo);font-family:var(--font-ui)}
.personal-caja{max-width:440px;background:var(--blanco);border-radius:var(--r);padding:34px;text-align:center;box-shadow:var(--shadow)}
.personal-ico{color:var(--verde);margin-bottom:12px}
.personal-tit{margin:0 0 10px;color:var(--texto)}
.personal-texto{color:var(--gris);font-size:14.5px;line-height:1.55;margin:0 0 24px}
.personal-acciones{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.personal-ir{background:var(--verde);color:var(--blanco);text-decoration:none;padding:12px 22px;border-radius:var(--r-sm);font-weight:600;font-size:14.5px;font-family:var(--font-display)}
.personal-salir{background:var(--blanco);color:var(--gris);border:1px solid var(--linea);padding:12px 22px;border-radius:var(--r-sm);font-weight:600;font-size:14.5px;font-family:var(--font-display);cursor:pointer}
</style>
