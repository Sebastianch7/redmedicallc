import { ref } from 'vue'
import { aplicarMarca, cargarMarcaPorOrg, cargarMarcaPorSlug, slugDesdeUbicacion, type MarcaClinica } from '@redmedica/domain-marca'
import { sb } from './supabase'

/**
 * Marca de la clínica en el staff (ALCANCE_MVP.md Prueba 2.8). Antes de
 * iniciar sesión sale del enlace propio (`/c/<slug>`, `?clinica=`, o el
 * subdominio si `VITE_DOMINIO_BASE` está definido); con la sesión iniciada,
 * de la clínica de la persona. Sin marca configurada se ve RedMédica, igual
 * que siempre.
 */
const marca = ref<MarcaClinica | null>(null)
const TITULO_ORIGINAL = typeof document !== 'undefined' ? document.title : ''
const TITULO = { conMarca: 'Gestión clínica', original: TITULO_ORIGINAL }

function poner(m: MarcaClinica | null): void {
  marca.value = m
  aplicarMarca(document, m, TITULO)
}

export function useMarca() {
  /** Marca del enlace por el que se entró (pantalla de acceso). */
  async function cargarDesdeUrl(): Promise<void> {
    const slug = slugDesdeUbicacion(window.location, import.meta.env.VITE_DOMINIO_BASE)
    if (slug) poner(await cargarMarcaPorSlug(sb, slug))
  }

  /** Marca de la clínica de la sesión (barra superior). */
  async function cargarDeOrg(orgId: string | null): Promise<void> {
    poner(orgId ? await cargarMarcaPorOrg(sb, orgId) : null)
  }

  return { marca, cargarDesdeUrl, cargarDeOrg, poner }
}
