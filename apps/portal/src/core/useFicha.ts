import { onUnmounted, ref } from 'vue'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { resolveOrThrow } from '@redmedica/data-access'
import { useNotify } from '@redmedica/ui-kit'
import { sb } from './supabase'
import { useChatAbierto } from './chatAbierto'
import { avisoMensaje, avisoResultado, DURACION_AVISO_MS } from './avisoEnVivo'
import {
  ir,
  useEstadoPortal,
  type Aviso,
  type CitaParaOpinar,
  type Control,
  type PortalBundle,
  type PortalInicio,
  type PromoMedico,
} from './estado'

/**
 * Carga el "bundle" de la ficha activa — igual a `cargar()` de
 * portal.html:874-899. Es carga de sesión, no de un módulo en particular:
 * `ficha`/`resultados`/`recetas`/`chat` (y más adelante otros módulos) leen
 * todos del mismo `E.datos`/`E.inicio`, cargados una sola vez por cambio de
 * clínica activa — por eso vive en `core/`, no en `modules/inicio/`.
 */
export function useFicha() {
  const { ficha, datos, inicio, controles, avisos, paraOpinar, promo, seccion } = useEstadoPortal()
  const cargando = ref(false)
  const error = ref<string | null>(null)

  let canal: RealtimeChannel | null = null
  /** Resultados ya avisados: un examen puede llegar como INSERT y después como UPDATE del "solicitado". */
  const resultadosAvisados = new Set<string>()
  const { toast } = useNotify()

  async function nombreMedico(id: string | null | undefined): Promise<string | null> {
    if (!id || !ficha.value) return null
    try {
      const r = await resolveOrThrow<{ medicos?: Array<{ id: string; nombre: string }> }>(
        sb.rpc('portal_mis_medicos', { p_patient: ficha.value })
      )
      return (r.medicos || []).find((m) => m.id === id)?.nombre || null
    } catch {
      return null
    }
  }

  function alLlegarResultado(r: { id?: string; status?: string; name?: string }): void {
    if (r.status !== 'resultado' || !r.id || resultadosAvisados.has(r.id)) return
    resultadosAvisados.add(r.id)
    toast(avisoResultado(r.name), 'ok', DURACION_AVISO_MS, seccion.value === 'resultados' ? null : { texto: 'Ver', alHacer: () => ir('resultados') })
    if (seccion.value === 'resultados' || seccion.value === 'inicio') cargar(true)
  }

  /**
   * La respuesta del médico y los resultados nuevos aparecen solos, sin que
   * el paciente tenga que recargar — igual a `escucharEnVivo()` de
   * portal.html:904-926 (cierra el canal anterior antes de abrir uno nuevo).
   * Además avisa con un toast, salvo que ya esté mirando esa conversación.
   * Necesita que el paciente pueda leer sus filas (`_respaldo_realtime_paciente`):
   * el tiempo real solo entrega lo que la cuenta puede leer.
   */
  function escucharEnVivo(): void {
    if (!ficha.value) return
    try {
      if (canal) {
        sb.removeChannel(canal)
        canal = null
      }
      canal = sb
        .channel('paciente-' + ficha.value)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'patient_messages', filter: 'patient_id=eq.' + ficha.value },
          (p) => {
            const m = (p.new || {}) as { sender?: string; body?: string; professional_id?: string | null }
            if (m.sender !== 'medico') return
            const { medicoAbiertoId, pedirRecarga } = useChatAbierto()
            const mirandoEsta = seccion.value === 'chat' && !!medicoAbiertoId.value && medicoAbiertoId.value === m.professional_id
            // Si la está mirando, la recarga lo marca leído y pone al día el punto; pedirlo acá también podría pisarlo con un valor viejo.
            if (!mirandoEsta) {
              resolveOrThrow<PortalInicio>(sb.rpc('portal_inicio', { p_patient: ficha.value! }))
                .then((i) => {
                  inicio.value = i
                })
                .catch(() => {})
            }
            if (seccion.value === 'chat' && medicoAbiertoId.value) pedirRecarga()
            if (!mirandoEsta) {
              void nombreMedico(m.professional_id).then((n) =>
                toast(avisoMensaje(n, m.body || ''), 'info', DURACION_AVISO_MS, {
                  texto: 'Ver',
                  alHacer: () => {
                    if (m.professional_id) useChatAbierto().pedirAbrir(m.professional_id, n || 'Tu médico')
                    if (seccion.value === 'chat') pedirRecarga()
                    ir('chat')
                  },
                })
              )
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'exam_results', filter: 'patient_id=eq.' + ficha.value },
          (p) => {
            const r = (p.new || {}) as { id?: string; status?: string; name?: string }
            if (r.status === 'resultado') alLlegarResultado(r)
            else if (seccion.value === 'resultados' || seccion.value === 'inicio') cargar(true)
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'exam_results', filter: 'patient_id=eq.' + ficha.value },
          (p) => alLlegarResultado((p.new || {}) as { id?: string; status?: string; name?: string })
        )
        .subscribe()
    } catch {
      /* si falla, la app sigue funcionando con recarga manual */
    }
  }

  onUnmounted(() => {
    if (canal) sb.removeChannel(canal)
  })

  /** `silencioso`: refresco en vivo (llegó un resultado). No pone "Cargando…": la pantalla no parpadea. */
  async function cargar(silencioso = false): Promise<void> {
    if (!ficha.value) return
    cargando.value = !silencioso
    error.value = null
    try {
      const [d, i, c, av, op, pr] = await Promise.all([
        resolveOrThrow<PortalBundle>(sb.rpc('portal_bundle', { p_patient: ficha.value })),
        resolveOrThrow<PortalInicio>(sb.rpc('portal_inicio', { p_patient: ficha.value })),
        resolveOrThrow<{ controles?: Control[] }>(sb.rpc('portal_controles', { p_patient: ficha.value })).catch(
          () => ({ controles: [] })
        ),
        resolveOrThrow<{ avisos?: Aviso[] }>(sb.rpc('portal_avisos', { p_patient: ficha.value })).catch(() => ({
          avisos: [],
        })),
        resolveOrThrow<{ citas?: CitaParaOpinar[] }>(sb.rpc('portal_para_opinar')).catch(() => ({ citas: [] })),
        // El espacio promocionado. Si falla, el Inicio se dibuja igual: la
        // publicidad nunca puede romper la pantalla donde el paciente busca
        // el resultado de un examen.
        resolveOrThrow<PromoMedico[]>(sb.rpc('directorio_destacados', { p_cuantos: 1 })).catch(() => []),
      ])
      datos.value = d
      inicio.value = i
      controles.value = c.controles || []
      avisos.value = av.avisos || []
      paraOpinar.value = op.citas || []
      promo.value = Array.isArray(pr) ? pr : []
      // Se cuenta la aparición: es lo que el médico paga y después ve medido
      // en su panel. Cobrar por un espacio que no se mide es venderle humo.
      for (const m of promo.value) {
        sb.rpc('directorio_registrar_vista', { p_professional: m.id, p_que: 'portada' })
      }
      escucharEnVivo()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No pudimos abrir esta ficha.'
    } finally {
      cargando.value = false
    }
  }

  return { cargando, error, cargar }
}
