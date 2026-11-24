import { ref } from 'vue'
import { fmtDate } from '@redmedica/date-utils'
import { sb } from './supabase'
import { useEstadoStaff } from './estado'
import { ymd } from '../modules/agenda/fechaCalendario'
import { nombreSaludo } from './saludo'

export interface ResumenBienvenida {
  citasHoy: number
  urgenciasActivas: number
  hospitalizados: number
  sinConfirmar: number
}

const abierto = ref(false)
const resumen = ref<ResumenBienvenida | null>(null)
const nombre = ref('')
const fecha = ref('')
let yaMostrada = false

/** Igual a `greetingWord()` de index.html:2555. */
function saludo(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

/**
 * "Pantalla de bienvenida" post-login — igual a `showWelcome()`/`refreshAll()`
 * de index.html:2546-2592. Se muestra una sola vez por carga de página
 * (`yaMostrada`, equivalente a `window._welcomeShown` del original — se
 * resetea con cada F5, no persiste en `localStorage`). Si Supabase no
 * responde, el `catch` deja el modal cerrado sin avisar, igual al original
 * ("si falla, no molesta").
 */
export function useBienvenida() {
  async function mostrarSiCorresponde(): Promise<void> {
    if (yaMostrada) return
    yaMostrada = true
    try {
      const hoy = ymd(new Date())
      const fromISO = new Date(hoy + 'T00:00:00').toISOString()
      const toISO = new Date(hoy + 'T23:59:59.999').toISOString()
      const [{ count: citasHoy }, { count: sinConfirmar }, { count: urgenciasActivas }, { count: hospitalizados }] = await Promise.all([
        sb.from('appointments').select('*', { count: 'exact', head: true }).gte('starts_at', fromISO).lte('starts_at', toISO),
        sb.from('appointments').select('*', { count: 'exact', head: true }).eq('status', 'agendada').gte('starts_at', fromISO).lte('starts_at', toISO),
        sb.from('er_visits').select('*', { count: 'exact', head: true }).neq('status', 'finalizado'),
        sb.from('admissions').select('*', { count: 'exact', head: true }).eq('status', 'activo'),
      ])

      const { userName } = useEstadoStaff()
      nombre.value = nombreSaludo(userName.value)
      try {
        fecha.value = new Date().toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' })
      } catch {
        fecha.value = fmtDate(new Date())
      }
      resumen.value = {
        citasHoy: citasHoy || 0,
        sinConfirmar: sinConfirmar || 0,
        urgenciasActivas: urgenciasActivas || 0,
        hospitalizados: hospitalizados || 0,
      }
      abierto.value = true
    } catch {
      // Igual a index.html:2590: si falla, no molesta.
    }
  }

  function cerrar(): void {
    abierto.value = false
  }

  return { abierto, resumen, nombre, fecha, saludo, mostrarSiCorresponde, cerrar }
}
