<script setup lang="ts">
/**
 * Juego de íconos propio de portal.html (líneas 491-534) — distinto del
 * sprite de `@redmedica/ui-kit` (ese es el de index.html/staff). Un trazo,
 * un grosor, una caja de 24, igual que el original.
 */
</script>

<template>
  <svg width="0" height="0" class="sprite-oculto" aria-hidden="true">
    <defs>
      <g id="i-inicio"><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" /><path d="M9.5 21v-6h5v6" /></g>
      <g id="i-lab"><path d="M9 3h6" /><path d="M10 3v6.5L5.2 18A2 2 0 0 0 7 21h10a2 2 0 0 0 1.8-3L14 9.5V3" /><path d="M7.5 15h9" /></g>
      <g id="i-receta"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></g>
      <g id="i-chat"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z" /></g>
      <g id="i-red"><path d="M6 3v5a4 4 0 0 0 8 0V3" /><path d="M6 3H4.5M14 3h1.5" /><path d="M10 12v3a4 4 0 0 0 8 0v-1.5" /><circle cx="18" cy="10" r="2.2" /></g>
      <g id="i-video"><rect x="3" y="6" width="12" height="12" rx="2" /><path d="M15 10.5 21 7v10l-6-3.5" /></g>
      <g id="i-agenda"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></g>
      <g id="i-bajar"><path d="M12 3v12" /><path d="m7.5 10.5 4.5 4.5 4.5-4.5" /><path d="M4 20h16" /></g>
      <g id="i-clinica"><path d="M4 21V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v15" /><path d="M2 21h20" /><path d="M12 8v5M9.5 10.5h5" /><path d="M9 21v-4h6v4" /></g>
      <g id="i-persona"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></g>
      <g id="i-campana"><path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" /><path d="M10.5 20a2 2 0 0 0 3 0" /></g>
      <g id="i-escudo"><path d="M12 3 5 6v6c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6l-7-3z" /><path d="m9 12 2 2 4-4" /></g>
      <g id="i-ayuda"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.6 2.6 0 1 1 3.4 2.5c-.6.2-.9.8-.9 1.4v.4" /><path d="M12 17.5h.01" /></g>
      <g id="i-salir"><path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" /><path d="M10 8 6 12l4 4" /><path d="M6 12h9" /></g>
      <g id="i-derecha"><path d="m9 5 7 7-7 7" /></g>
      <g id="i-documento"><path d="M6.5 3h7l4.5 4.5V21H6.5z" /><path d="M13.5 3v4.5H18" /><path d="M9.5 13h5M9.5 16.5h5" /></g>
      <g id="i-ojo"><path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></g>
      <g id="i-buscar"><circle cx="11" cy="11" r="6.5" /><path d="m15.8 15.8 4.7 4.7" /></g>
      <g id="i-lugar"><path d="M12 21s6.8-6.3 6.8-11a6.8 6.8 0 1 0-13.6 0c0 4.7 6.8 11 6.8 11z" /><circle cx="12" cy="10" r="2.8" /></g>
      <g id="i-pantalla"><rect x="3" y="5.5" width="18" height="10.5" rx="1.5" /><path d="M9 20h6M12 16v4" /></g>
      <g id="i-candado"><rect x="6" y="11" width="12" height="9.5" rx="1.5" /><path d="M9 11V8.2a3 3 0 0 1 6 0V11" /><path d="M12 14.8v2.4" /></g>
      <g id="i-tarjeta"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10.2h18M6.5 14.5h3.5" /></g>
      <g id="i-verificado"><path d="m12 3.2 2.4 1.7 2.9-.2 1 2.8 2.4 1.7-1 2.8 1 2.8-2.4 1.7-1 2.8-2.9-.2-2.4 1.7-2.4-1.7-2.9.2-1-2.8-2.4-1.7 1-2.8-1-2.8 2.4-1.7 1-2.8 2.9.2z" /><path d="m8.8 12 2.2 2.2 4.2-4.4" /></g>
      <g id="i-tilde"><path d="m4.5 12.5 5 5 10-11" /></g>
      <g id="i-alerta"><path d="M12 3.4 22 20.6H2z" /><path d="M12 10v4.8M12 17.4v.1" /></g>
      <g id="i-historia"><path d="M8 4h8v3H8z" /><path d="M8 5.5H5.5v15.5h13V5.5H16" /><path d="M9 11.5h6M9 15h4" /></g>
      <g id="i-imagen"><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><path d="m3.5 15.5 4.5-4.5 3.5 3.5 3-3 6 6" /><circle cx="15.5" cy="8.6" r="1.2" /></g>
      <g id="i-factura"><path d="M6 3h12v18l-3-1.8-3 1.8-3-1.8-3 1.8z" /><path d="M9.5 8h5M9.5 12h5M9.5 16h3" /></g>
      <g id="i-papelera"><path d="M4.5 6.5h15" /><path d="M9.5 6.5V3.8h5V6.5" /><path d="m6.8 6.5.9 14h8.6l.9-14" /><path d="M10.5 10v7M13.5 10v7" /></g>
      <g id="i-editar"><path d="m4 20.2.9-4 11-11 3.1 3.1-11 11z" /><path d="m14 6.2 3.1 3.1" /></g>
      <g id="i-medicamento"><path d="M9 3.2h6M12 3.2v3.3" /><path d="M9.6 6.5h4.8v9.8a2.4 2.4 0 0 1-4.8 0z" /><path d="M12 16.3v4.5M10.9 9.2h2.6M10.9 11.6h2.6" /></g>
      <g id="i-signos"><path d="M12 3.2a2.1 2.1 0 0 1 2.1 2.1v8.4a4.4 4.4 0 1 1-4.2 0V5.3A2.1 2.1 0 0 1 12 3.2z" /><path d="M12 8.4v6.6" /></g>
      <g id="i-urgencia"><rect x="2.5" y="8" width="11" height="9" rx="1" /><path d="M13.5 11.2h3.7l3.8 3v2.8h-7.5" /><circle cx="6.2" cy="18" r="2" /><circle cx="17.6" cy="18" r="2" /><path d="M6.5 11.5h3M8 10v3" /></g>
      <g id="i-cama"><path d="M3 8.5v12" /><path d="M3 12.5h11a5 5 0 0 1 5 5v3" /><path d="M2.5 20.5h19" /><circle cx="7.4" cy="10" r="1.8" /></g>
      <g id="i-firma"><path d="M3 17.5c4.2 0 3.2-9.5 6.3-9.5s2.1 6.3 4.7 6.3 3.2-3.2 5.8-3.2" /><path d="M3 21h18" /></g>
      <g id="i-prohibido"><circle cx="12" cy="12" r="8.8" /><path d="M5.8 5.8 18.2 18.2" /></g>
      <g id="i-llave"><circle cx="15" cy="9" r="5" /><path d="M11.4 12.6 3 21v.5h3.5v-3H10" /></g>
      <g id="i-mas"><path d="M12 5v14M5 12h14" /></g>
      <g id="i-volver"><path d="M14.5 5.5 8 12l6.5 6.5" /></g>
      <g id="i-cerrar"><path d="m6 6 12 12M18 6 6 18" /></g>
      <g id="i-promo"><path d="M3 9.5h4l6-4v13l-6-4H3z" /><path d="M17 8.5a5 5 0 0 1 0 7" /></g>
      <g id="i-tiempo"><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.2 2" /></g>
    </defs>
  </svg>
</template>

<style scoped>
.sprite-oculto{position:absolute}
</style>
