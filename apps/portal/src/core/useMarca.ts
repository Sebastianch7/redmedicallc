import { ref } from 'vue'
import { aplicarMarca, cargarMarcaPorSlug, slugDesdeUbicacion, type MarcaClinica } from '@redmedica/domain-marca'
import { sb } from './supabase'

/**
 * Marca de la clínica en el portal del paciente (ALCANCE_MVP.md Prueba 2.8):
 * con el enlace propio de la clínica (`/c/<slug>`, `?clinica=`, o su
 * subdominio si `VITE_DOMINIO_BASE` está definido) el paciente ve el logo,
 * el nombre, la dirección y el color de su centro en lugar de RedMédica.
 * Sin enlace propio, todo igual que siempre.
 */
const marca = ref<MarcaClinica | null>(null)
const TITULO = { conMarca: 'Mi salud', original: typeof document !== 'undefined' ? document.title : '' }
let cargada = false

export function useMarca() {
  async function cargarDesdeUrl(): Promise<void> {
    if (cargada) return
    cargada = true
    const slug = slugDesdeUbicacion(window.location, import.meta.env.VITE_DOMINIO_BASE)
    marca.value = slug ? await cargarMarcaPorSlug(sb, slug) : null
    aplicarMarca(document, marca.value, TITULO)
  }
  return { marca, cargarDesdeUrl }
}
