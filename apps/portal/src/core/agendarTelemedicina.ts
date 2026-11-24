import { computed, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from './supabase'
import { usePrevision } from './prevision'
import { ir, useEstadoPortal } from './estado'
import { usePerfilMedico } from './perfilMedico'

interface HorariosLibresResponse {
  ok?: boolean
  error?: string
  minutos?: number
  horarios?: string[]
}

interface AgendarResponse {
  ok?: boolean
  error?: string
  medico?: string
  clinica?: string
  inicio?: string
}

interface PortalMeClinicasResponse {
  clinicas?: Array<{ ficha_id: string; clinica: string; estado: string }>
}

/** `yyyy-mm-dd` en huso local — igual a `DIA_CLAVE()` de portal.html:2559-2560. */
function diaClave(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const professionalId = ref<string | null>(null)
const minutos = ref(30)
const porDia = ref<Record<string, string[]>>({})
const mes = ref<Date | null>(null)
const dia = ref<string | null>(null)
const hora = ref<string | null>(null)
const motivo = ref('')
const cargando = ref(false)
const error = ref<string | null>(null)
const confirmando = ref(false)
const mensajeConfirmar = ref<string | null>(null)
const resultado = ref<{ medico: string; clinica: string; inicio: string } | null>(null)

/**
 * Calendario para agendar teleconsulta — igual a `AG`/`abrirAgenda()`/
 * `pintarAgenda()`/`elegirHora()`/`confirmarHora()` de portal.html:2554-2702.
 * Primero el día, después la hora — antes se volcaban los horarios sueltos y
 * el paciente tenía que reconstruir el calendario en su cabeza.
 */
export function useAgendarTelemedicina() {
  async function abrir(id: string): Promise<void> {
    professionalId.value = id
    cargando.value = true
    error.value = null
    resultado.value = null
    dia.value = null
    hora.value = null
    motivo.value = ''

    const r = await resolve<HorariosLibresResponse>(
      sb.rpc('portal_horarios_libres', { p_professional: id, p_desde: diaClave(new Date()), p_dias: 45 })
    )
    cargando.value = false
    if (!r.ok || !r.data.ok) {
      error.value = !r.ok ? r.error.message : r.data.error || 'No se pudo cargar.'
      return
    }
    minutos.value = r.data.minutos || 30
    const agrupado: Record<string, string[]> = {}
    for (const s of r.data.horarios || []) {
      const k = diaClave(new Date(s))
      ;(agrupado[k] ||= []).push(s)
    }
    porDia.value = agrupado
    const claves = Object.keys(agrupado).sort()
    if (!claves.length) {
      error.value = 'Este médico no tiene horarios libres en los próximos 45 días. Podés escribirle o probar con otro.'
      return
    }
    const [anio, m] = claves[0].split('-').map(Number)
    mes.value = new Date(anio, m - 1, 1)
  }

  function moverMes(n: number): void {
    if (!mes.value) return
    mes.value = new Date(mes.value.getFullYear(), mes.value.getMonth() + n, 1)
    dia.value = null
  }
  function elegirDia(k: string): void {
    dia.value = dia.value === k ? null : k
    hora.value = null
  }
  function elegirHora(s: string): void {
    hora.value = s
  }

  const horasDelDia = computed(() => (dia.value ? porDia.value[dia.value] || [] : []))

  async function confirmar(): Promise<void> {
    if (!hora.value || !professionalId.value) {
      mensajeConfirmar.value = 'Elegí un horario.'
      return
    }
    confirmando.value = true
    mensajeConfirmar.value = null
    const r = await resolve<AgendarResponse>(
      sb.rpc('portal_agendar_telemedicina', {
        p_professional: professionalId.value,
        p_starts_at: hora.value,
        p_reason: motivo.value.trim() || 'Teleconsulta',
        // La cita queda con la previsión y la tarifa que el paciente vio (la base la recalcula, no confía en el precio de acá).
        p_prevision: usePrevision().mia.value || undefined,
      })
    )
    confirmando.value = false
    if (!r.ok || !r.data.ok) {
      mensajeConfirmar.value = !r.ok ? r.error.message : r.data.error || 'No se pudo agendar.'
      return
    }
    resultado.value = { medico: r.data.medico || '', clinica: r.data.clinica || '', inicio: r.data.inicio || '' }
    hora.value = null
    // Refresca E.clinicas — una teleconsulta nueva puede activar un vínculo que estaba pendiente.
    const rMe = await resolve<PortalMeClinicasResponse>(sb.rpc('portal_me'))
    if (rMe.ok) {
      const { clinicas } = useEstadoPortal()
      clinicas.value = (rMe.data.clinicas as typeof clinicas.value) || []
    }
  }

  /** Igual al botón "Ver mis videollamadas" del aviso de éxito — cierra el perfil y navega. */
  function verMisVideollamadas(): void {
    usePerfilMedico().cerrar()
    ir('teleconsultas')
  }

  return {
    professionalId,
    minutos,
    porDia,
    mes,
    dia,
    hora,
    motivo,
    cargando,
    error,
    confirmando,
    mensajeConfirmar,
    resultado,
    horasDelDia,
    abrir,
    moverMes,
    elegirDia,
    elegirHora,
    confirmar,
    verMisVideollamadas,
  }
}
