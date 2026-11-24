import { reactive, ref } from 'vue'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import { imprimirEnPapel } from '../../../core/imprimir'
import { cargarFichaPaciente } from '../../pacientes/api'
import { titleCase } from '../../../core/titleCase'
import { CHARGE_CATS, EXAM_CATS } from '../../urgencia/constants'
import {
  TEXTO_CONSENTIMIENTO,
  ordenExamenHtml,
  recetaHtml,
  type FirmaProfesional,
  certificadoHtml,
  consentimientoHtml,
  cuerpoCertificado,
  recipeHtml,
  textoPlano,
  type DatosCertificado,
  type ItemRecipe,
  type MembreteDoc,
  type PacienteDoc,
} from '../impresion'

type Abierto = 'certificado' | 'recipe' | 'consentimiento' | null
type RecetaItems = Array<{ medication?: string; dose?: string; instructions?: string }>
type OrdenItems = Array<{ name?: string; category?: string }>

const abierto = ref<Abierto>(null)
const paciente = ref<PacienteDoc | null>(null)
const patientId = ref<string | null>(null)
/** Consulta desde la que se emite el certificado (se guarda como `consultation_id`), igual a `enc.kind==='consulta'` de index.html:2094. */
const consultationId = ref<string | null>(null)
const imprimiendo = ref(false)

const cert = reactive<DatosCertificado>({ tipo: 'reposo', fecha: '', dias: '3', dx: '', obs: '', textoLibre: '' })
const recipe = reactive<{ items: ItemRecipe[]; obs: string }>({ items: [], obs: '' })
const consentimiento = reactive({ procedimiento: '', texto: TEXTO_CONSENTIMIENTO })

function hoyLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function membrete(): MembreteDoc {
  const { org, userName, userSpecialty, userLicense } = useEstadoStaff()
  return {
    organizacion: { name: org.value?.name, address: org.value?.address, phone: org.value?.phone, rif: org.value?.rif },
    userName: userName.value,
    userSpecialty: userSpecialty.value,
    userLicense: userLicense.value,
  }
}

async function cargarPaciente(id: string): Promise<boolean> {
  patientId.value = id
  const p = await cargarFichaPaciente(id)
  if (!p) return false
  paciente.value = { name: p.name, document: p.document, birthdate: p.birthdate, address: p.address }
  return true
}

/**
 * Certificado médico, récipe libre y consentimiento informado — igual a
 * `openCertificado()`/`openRecipe()`/`openConsentimiento()` de
 * index.html:2027-2172. Un solo estado compartido: se abren desde la
 * consulta, la ficha del paciente y la ficha de urgencia.
 */
export function useDocumentos() {
  async function abrirCertificado(id: string, opts: { dx?: string; consultationId?: string | null } = {}): Promise<boolean> {
    if (!(await cargarPaciente(id))) return false
    consultationId.value = opts.consultationId ?? null
    Object.assign(cert, { tipo: 'reposo', fecha: hoyLocal(), dias: '3', dx: opts.dx || '', obs: '', textoLibre: '' })
    abierto.value = 'certificado'
    return true
  }

  async function abrirRecipe(id: string): Promise<boolean> {
    if (!(await cargarPaciente(id))) return false
    recipe.items = [{ name: '', dose: '' }]
    recipe.obs = ''
    abierto.value = 'recipe'
    return true
  }

  async function abrirConsentimiento(id: string): Promise<boolean> {
    if (!(await cargarPaciente(id))) return false
    consentimiento.procedimiento = ''
    consentimiento.texto = TEXTO_CONSENTIMIENTO
    abierto.value = 'consentimiento'
    return true
  }

  function cerrar(): void {
    abierto.value = null
  }

  /**
   * Igual a `printCertificado()` de index.html:2057-2106: se guarda ANTES de
   * imprimir (`certificado_guardar`), así el paciente puede volver a
   * descargar el mismo texto y verificarlo por folio. Si no se puede
   * guardar, igual se imprime (y se avisa).
   */
  async function imprimirCertificado(): Promise<{ folio: string | null; aviso?: string }> {
    if (!paciente.value || !patientId.value) return { folio: null }
    if (cert.tipo === 'libre' && !cert.textoLibre.trim()) return { folio: null, aviso: 'Escribí el texto del certificado' }
    imprimiendo.value = true
    let folio: string | null = null
    let aviso: string | undefined
    try {
      const { myProfId } = useEstadoStaff()
      const { data, error } = await sb.rpc('certificado_guardar', {
        p_patient: patientId.value,
        p_kind: cert.tipo,
        p_texto: textoPlano(cuerpoCertificado(paciente.value, cert)),
        p_issued: cert.fecha || undefined,
        p_dias: cert.tipo === 'reposo' && cert.dias ? Number(cert.dias) : undefined,
        p_dx: cert.dx.trim() || undefined,
        p_obs: cert.obs.trim() || undefined,
        p_consultation: consultationId.value || undefined,
        p_professional: myProfId.value || undefined,
      })
      const r = data as { ok?: boolean; folio?: string; error?: string } | null
      if (error) aviso = 'El certificado se imprime, pero no se pudo guardar.'
      else if (r?.ok) folio = r.folio || null
      else if (r?.error) aviso = r.error
    } catch {
      aviso = 'El certificado se imprime, pero no se pudo guardar.'
    }
    imprimiendo.value = false
    imprimirEnPapel(certificadoHtml(paciente.value, membrete(), cert, folio))
    return { folio, aviso }
  }

  /** Igual a `printRecipe()` de index.html:2124-2140. */
  function imprimirRecipe(): { ok: boolean; error?: string } {
    if (!paciente.value) return { ok: false }
    const items = recipe.items.map((it) => ({ name: it.name.trim(), dose: it.dose.trim() })).filter((it) => it.name)
    if (!items.length) return { ok: false, error: 'Agregá al menos un medicamento' }
    imprimirEnPapel(recipeHtml(paciente.value, membrete(), items, recipe.obs))
    return { ok: true }
  }

  /** Igual a `printConsentimiento()` de index.html:2172-2190. */
  function imprimirConsentimiento(): void {
    if (!paciente.value) return
    imprimirEnPapel(consentimientoHtml(paciente.value, membrete(), consentimiento.procedimiento, consentimiento.texto))
  }

  /** Igual a `printDocument('receta', rec)` de index.html:5766 — imprime una receta ya guardada. */
  async function imprimirReceta(rxId: string): Promise<boolean> {
    const { data } = await sb.from('prescriptions').select('patient_id,items,notes,issued_at,created_at,professionals(name,specialty,license)').eq('id', rxId).maybeSingle()
    if (!data) return false
    const r = data as unknown as { patient_id: string; items: unknown; notes: string | null; issued_at: string | null; created_at: string; professionals: FirmaProfesional | null }
    const pac = await cargarFichaPaciente(r.patient_id)
    if (!pac) return false
    imprimirEnPapel(
      recetaHtml(
        { name: pac.name, document: pac.document, birthdate: pac.birthdate },
        membrete(),
        { items: Array.isArray(r.items) ? (r.items as RecetaItems) : [], notes: r.notes, fecha: r.issued_at || r.created_at },
        r.professionals
      )
    )
    return true
  }

  /** Igual a `printExamOrder(orderId, patientId)` de index.html:5689 — imprime una orden ya guardada. */
  async function imprimirOrden(orderId: string): Promise<boolean> {
    const { data } = await sb.from('exam_orders').select('patient_id,items,clinical_info,created_at,professionals(name,specialty,license)').eq('id', orderId).maybeSingle()
    if (!data) return false
    const o = data as unknown as { patient_id: string; items: unknown; clinical_info: string | null; created_at: string; professionals: FirmaProfesional | null }
    const pac = await cargarFichaPaciente(o.patient_id)
    if (!pac) return false
    const prof = o.professionals ? { ...o.professionals, name: titleCase(o.professionals.name) } : null
    const nombreCategoria = (k: string) => EXAM_CATS[k as keyof typeof EXAM_CATS] || CHARGE_CATS[k] || k
    imprimirEnPapel(
      ordenExamenHtml(
        { name: pac.name, document: pac.document, birthdate: pac.birthdate },
        membrete(),
        { items: Array.isArray(o.items) ? (o.items as OrdenItems) : [], clinicalInfo: o.clinical_info, fecha: o.created_at },
        prof,
        nombreCategoria
      )
    )
    return true
  }

  return {
    imprimirReceta,
    imprimirOrden,
    abierto,
    paciente,
    cert,
    recipe,
    consentimiento,
    imprimiendo,
    abrirCertificado,
    abrirRecipe,
    abrirConsentimiento,
    cerrar,
    imprimirCertificado,
    imprimirRecipe,
    imprimirConsentimiento,
  }
}
