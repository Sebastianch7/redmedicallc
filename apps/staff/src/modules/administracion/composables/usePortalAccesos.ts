import { computed, reactive, ref } from 'vue'
import { tienePermiso } from '../../../core/roleAccess'
import { useNotify } from '@redmedica/ui-kit'
import { ymd } from '../../agenda/fechaCalendario'
import { cargarPortal, contarPendientesPortal, decidirPortalRpc, registrarAcuerdoDatos, registrarConsentimiento, revocarAcuerdoDatos } from '../api'
import type { AcuerdoDatos, ConsentimientoVigente, EstadoPatientLink, PatientLinkRaw } from '../types'

const links = ref<PatientLinkRaw[]>([])
const acuerdo = ref<AcuerdoDatos>({ firmado: false, version: null, fecha: null, firmante: null, cargo: null, documento: null })
const firmas = ref<Record<string, ConsentimientoVigente>>({})
const cargando = ref(false)

const badgePendientes = ref(0)

const modalAcuerdoAbierto = ref(false)
const formAcuerdo = reactive({ version: '', fecha: '', firmante: '', cargo: '', documento: '' })

const modalConsentimientoAbierto = ref(false)
const linkActivo = ref<{ id: string; nombre: string } | null>(null)
const formConsentimiento = reactive({ alcance: 'historia_y_examenes', medio: 'papel_firmado', version: '', fecha: '', firmante: '', parentesco: '', documento: '' })

/**
 * "Accesos al portal" — igual a `loadPortalLinks()`/`decidirPortal()`/
 * `acuerdoAbrir()`/`acuerdoGuardar()`/`acuerdoRevocar()`/`consAbrir()`/
 * `consGuardar()` de index.html:9768-10016. "Dos firmas, no una": el
 * acuerdo institucional y el consentimiento del paciente son requisitos
 * *independientes* — `decidir()` reacciona a cada flag de bloqueo por
 * separado, sin asumir que arreglar uno resuelve el otro.
 */
export function usePortalAccesos() {
  const { toast } = useNotify()

  const puedeGestionar = computed(() => tienePermiso('portal_accesos'))
  const pendientes = computed(() => links.value.filter((l) => l.status === 'pendiente').length)

  /** Igual a `refreshPortalBadge()` de index.html:10019-10025 — el número de la pestaña, sin necesidad de tenerla abierta. */
  async function refrescarBadge(): Promise<void> {
    if (!tienePermiso('portal_accesos')) return
    badgePendientes.value = await contarPendientesPortal()
  }

  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      const r = await cargarPortal()
      links.value = r.links
      acuerdo.value = r.acuerdo
      firmas.value = r.firmas
    } finally {
      cargando.value = false
    }
    await refrescarBadge()
  }

  /** Igual a `decidirPortal()` de index.html:9888-9902. */
  async function decidir(id: string, status: EstadoPatientLink, historial: boolean): Promise<void> {
    const r = await decidirPortalRpc(id, status, historial)
    if (!r.ok) {
      if (r.faltaAcuerdo) {
        toast(r.error || 'Falta el acuerdo', 'err')
        abrirAcuerdo()
        return
      }
      if (r.faltaConsentimiento) {
        toast(r.error || 'Falta el consentimiento', 'err')
        abrirConsentimiento(id, '')
        return
      }
      toast(r.error || 'No se pudo guardar', 'err')
      return
    }
    toast(status === 'activo' ? (historial ? 'Acceso autorizado con historial completo' : 'Acceso autorizado') : 'Acceso revocado', 'ok')
    await cargar()
  }

  /** Igual a `acuerdoAbrir()` de index.html:9913-9944. */
  function abrirAcuerdo(): void {
    if (!tienePermiso('clinica_configurar')) {
      toast('Solo la dirección de la clínica puede registrar el acuerdo.', 'err')
      return
    }
    formAcuerdo.version = acuerdo.value.version || ''
    formAcuerdo.fecha = acuerdo.value.fecha || ymd(new Date())
    formAcuerdo.firmante = acuerdo.value.firmante || ''
    formAcuerdo.cargo = acuerdo.value.cargo || ''
    formAcuerdo.documento = acuerdo.value.documento || ''
    modalAcuerdoAbierto.value = true
  }

  function cerrarAcuerdo(): void {
    modalAcuerdoAbierto.value = false
  }

  async function guardarAcuerdo(): Promise<{ ok: boolean; error?: string }> {
    if (!formAcuerdo.version || !formAcuerdo.fecha || !formAcuerdo.firmante) return { ok: false, error: 'Faltan la versión, la fecha y quién firmó.' }
    const r = await registrarAcuerdoDatos({ version: formAcuerdo.version, fecha: formAcuerdo.fecha, firmante: formAcuerdo.firmante, cargo: formAcuerdo.cargo.trim() || null, documento: formAcuerdo.documento.trim() || null })
    if (!r.ok) return { ok: false, error: r.error }
    cerrarAcuerdo()
    await cargar()
    return { ok: true }
  }

  async function revocarAcuerdo(motivo: string): Promise<{ ok: boolean; error?: string }> {
    const r = await revocarAcuerdoDatos(motivo)
    if (!r.ok) return { ok: false, error: r.error }
    cerrarAcuerdo()
    await cargar()
    return { ok: true }
  }

  /** Igual a `consAbrir()` de index.html:9969-10001. */
  function abrirConsentimiento(linkId: string, nombre: string): void {
    linkActivo.value = { id: linkId, nombre }
    formConsentimiento.alcance = 'historia_y_examenes'
    formConsentimiento.medio = 'papel_firmado'
    formConsentimiento.version = ''
    formConsentimiento.fecha = ymd(new Date())
    formConsentimiento.firmante = nombre
    formConsentimiento.parentesco = ''
    formConsentimiento.documento = ''
    modalConsentimientoAbierto.value = true
  }

  function cerrarConsentimiento(): void {
    modalConsentimientoAbierto.value = false
  }

  async function guardarConsentimiento(): Promise<{ ok: boolean; error?: string }> {
    if (!linkActivo.value) return { ok: false }
    if (!formConsentimiento.version || !formConsentimiento.fecha || !formConsentimiento.firmante) return { ok: false, error: 'Faltan la versión, la fecha y quién firmó.' }
    const r = await registrarConsentimiento({
      linkId: linkActivo.value.id,
      version: formConsentimiento.version,
      fecha: formConsentimiento.fecha,
      medio: formConsentimiento.medio,
      firmante: formConsentimiento.firmante,
      alcance: formConsentimiento.alcance,
      parentesco: formConsentimiento.parentesco.trim() || null,
      documento: formConsentimiento.documento.trim() || null,
    })
    if (!r.ok) return { ok: false, error: r.error }
    cerrarConsentimiento()
    await cargar()
    return { ok: true }
  }

  return {
    links,
    acuerdo,
    firmas,
    cargando,
    puedeGestionar,
    pendientes,
    badgePendientes,
    refrescarBadge,
    cargar,
    decidir,
    modalAcuerdoAbierto,
    formAcuerdo,
    abrirAcuerdo,
    cerrarAcuerdo,
    guardarAcuerdo,
    revocarAcuerdo,
    modalConsentimientoAbierto,
    linkActivo,
    formConsentimiento,
    abrirConsentimiento,
    cerrarConsentimiento,
    guardarConsentimiento,
  }
}
