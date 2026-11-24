import { ref } from 'vue'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import { agregarResultado } from '../../urgencia/api'
import { digitosDocumento, parsearResultadosExcel, variantesDocumento, type FilaResultado } from '../helpers'

export interface FilaRevisada extends FilaResultado {
  paciente: { id: string; name: string }
}

export interface Revision {
  filas: FilaRevisada[]
  errores: string[]
}

const abierto = ref(false)
const texto = ref('')
const revision = ref<Revision | null>(null)
const revisando = ref(false)
const guardando = ref(false)
const progreso = ref(0)

function hoyLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Busca los pacientes de la clínica por cédula, en tandas, y los agrupa por los dígitos del documento. */
async function pacientesPorCedula(documentos: string[]): Promise<Map<string, { id: string; name: string }[]>> {
  const { orgId } = useEstadoStaff()
  const variantes = [...new Set(documentos.flatMap(variantesDocumento))]
  const porDigitos = new Map<string, { id: string; name: string }[]>()
  const vistos = new Set<string>()
  for (let i = 0; i < variantes.length; i += 150) {
    const { data, error } = await sb
      .from('patients')
      .select('id,name,document')
      .eq('organization_id', orgId.value || '')
      .in('document', variantes.slice(i, i + 150))
    if (error) throw new Error('No se pudieron buscar los pacientes: ' + error.message)
    for (const p of data || []) {
      if (vistos.has(p.id)) continue
      vistos.add(p.id)
      const k = digitosDocumento(p.document)
      porDigitos.set(k, [...(porDigitos.get(k) || []), { id: p.id, name: p.name }])
    }
  }
  return porDigitos
}

/**
 * Carga masiva de resultados de examen ("pegar desde Excel"). Cada fila se
 * guarda con el mismo `agregarResultado()` de la carga individual, así que
 * el aviso al paciente (WhatsApp `resultado_listo` y portal) sale igual que
 * si se hubiera cargado a mano, uno por uno.
 */
export function useCargaMasiva() {
  function abrir(): void {
    texto.value = ''
    revision.value = null
    progreso.value = 0
    abierto.value = true
  }

  function cerrar(): void {
    if (guardando.value) return
    abierto.value = false
  }

  async function revisar(): Promise<{ ok: boolean; error?: string }> {
    const parse = parsearResultadosExcel(texto.value, hoyLocal())
    revisando.value = true
    try {
      const porDigitos = parse.filas.length ? await pacientesPorCedula(parse.filas.map((f) => f.documento)) : new Map()
      const filas: FilaRevisada[] = []
      const errores = [...parse.errores]
      for (const f of parse.filas) {
        const ps = porDigitos.get(digitosDocumento(f.documento)) || []
        if (ps.length === 1) filas.push({ ...f, paciente: ps[0] })
        else if (!ps.length) errores.push(`Fila ${f.fila}: no hay ningún paciente con cédula ${f.documento} en esta clínica.`)
        else errores.push(`Fila ${f.fila}: hay ${ps.length} pacientes con cédula ${f.documento} — cargalo a mano desde su ficha.`)
      }
      revision.value = { filas, errores }
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo revisar' }
    } finally {
      revisando.value = false
    }
  }

  async function guardar(): Promise<{ guardados: number; fallidos: string[] }> {
    const filas = revision.value?.filas || []
    const fallidos: string[] = []
    let guardados = 0
    guardando.value = true
    progreso.value = 0
    for (const f of filas) {
      try {
        await agregarResultado(
          f.paciente.id,
          null,
          { category: f.category, status: 'resultado', name: f.name, performedAt: f.performedAt, report: f.report, fileUrl: f.fileUrl },
          f.valores.length ? f.valores : undefined,
        )
        guardados++
      } catch (e) {
        fallidos.push(`Fila ${f.fila} (${f.paciente.name}, ${f.name}): ${e instanceof Error ? e.message : 'error'}`)
      }
      progreso.value++
    }
    guardando.value = false
    if (!fallidos.length) abierto.value = false
    else revision.value = { filas: [], errores: fallidos }
    return { guardados, fallidos }
  }

  return { abierto, texto, revision, revisando, guardando, progreso, abrir, cerrar, revisar, guardar }
}
