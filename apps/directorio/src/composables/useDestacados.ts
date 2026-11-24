import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../core/supabase'
import type { MedicoResumen } from '../types'

// Singleton — igual que usePortada()/useBusqueda(): App.vue lo carga y
// Portada.vue lo lee; si cada uno tuviera su propia instancia, la sección
// nunca vería los datos que App.vue pidió.
const destacados = ref<MedicoResumen[]>([])

/**
 * Igual a cargarDestacados() en medicos.html:443-465. Se pide aparte de la
 * portada porque rota por hora (comentario original) — si no hay nadie con
 * membresía al día, la sección directamente no existe (no se muestra caja
 * vacía). Registra una vista por cada destacado mostrado (fire-and-forget,
 * igual que el original — no se espera ni se maneja error).
 */
export function useDestacados() {
  async function cargar(): Promise<void> {
    const r = await resolve<MedicoResumen[]>(sb.rpc('directorio_destacados', { p_cuantos: 3 }))
    if (!r.ok || !Array.isArray(r.data) || !r.data.length) return
    destacados.value = r.data
    for (const m of r.data) {
      sb.rpc('directorio_registrar_vista', { p_professional: m.id, p_que: 'portada' })
    }
  }

  return { destacados, cargar }
}
