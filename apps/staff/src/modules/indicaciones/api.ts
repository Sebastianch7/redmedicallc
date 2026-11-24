import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import { docCol, docLink, encCol, type EncuentroDocumento } from '@redmedica/domain-encuentro'
import { agregarMedicamento, cargarACuenta } from '../urgencia/api'

/**
 * Widget "Indicar medicamentos, laboratorio e imágenes" — igual a
 * `quickAddMed()`/`_quickRxItem()`/`quickAddExam()`/`saveExamBasket()`/
 * `loadIndCart()`/`delInd*()` de index.html:7403-7570. Sirve para los tres
 * encuentros: en urgencia/hospitalización un medicamento es una
 * `medication_orders`; en una consulta se agrega como renglón de la receta
 * de esa consulta. Todo lo indicado se carga a la cuenta (`cargar_a_cuenta`).
 */

export interface ItemCarrito {
  label: string
  quitar: { tipo: 'med'; id: string } | { tipo: 'rx'; id: string; idx: number } | { tipo: 'orden'; id: string }
}

export interface Carrito {
  meds: ItemCarrito[]
  examenes: ItemCarrito[]
}

type ItemRx = { medication?: string; name?: string; dose?: string; instructions?: string }

/** Igual a `loadIndCart()` (fuera del modo canasta): lo ya indicado en esta atención. */
export async function cargarCarrito(enc: EncuentroDocumento): Promise<Carrito> {
  const meds: ItemCarrito[] = []
  const examenes: ItemCarrito[] = []
  const eo = await sb.from('exam_orders').select('id,items').eq(docCol(enc), enc.id)
  for (const o of (eo.data as Array<{ id: string; items: unknown }>) || []) for (const it of Array.isArray(o.items) ? (o.items as Array<{ name?: string }>) : []) examenes.push({ label: it.name || '', quitar: { tipo: 'orden', id: o.id } })
  if (enc.kind === 'consulta') {
    const rx = await sb.from('prescriptions').select('id,items').eq('consultation_id', enc.id)
    for (const r of (rx.data as Array<{ id: string; items: unknown }>) || []) {
      const items = Array.isArray(r.items) ? (r.items as ItemRx[]) : []
      items.forEach((it, idx) => meds.push({ label: (it.medication || it.name || '') + (it.dose ? ' ' + it.dose : ''), quitar: { tipo: 'rx', id: r.id, idx } }))
    }
  } else {
    const mo = await sb.from('medication_orders').select('id,medication,dose,route').eq(encCol(enc), enc.id).order('ordered_at', { ascending: true })
    for (const m of (mo.data as Array<{ id: string; medication: string; dose: string | null; route: string | null }>) || [])
      meds.push({ label: (m.medication || '') + (m.dose ? ' ' + m.dose : '') + (m.route ? ' ' + m.route : ''), quitar: { tipo: 'med', id: m.id } })
  }
  return { meds, examenes }
}

/**
 * Igual a `quickAddMed()`/`_quickRxItem()`. La revisión de alergias e
 * interacciones (`rxRevisar`) la hace el composable antes de llamar acá.
 * Devuelve el aviso del cargo a la cuenta, si hubo.
 */
export async function agregarMedicamentoRapido(enc: EncuentroDocumento, name: string, dose: string, route: string): Promise<string | undefined> {
  if (enc.kind === 'consulta') {
    const item = { medication: name, dose: [dose, route].filter(Boolean).join(' '), instructions: '' }
    const { data: ex } = await sb.from('prescriptions').select('id,items').eq('consultation_id', enc.id).order('issued_at', { ascending: false }).limit(1)
    const ultima = (ex as Array<{ id: string; items: unknown }> | null)?.[0]
    if (ultima) {
      const items = [...(Array.isArray(ultima.items) ? (ultima.items as ItemRx[]) : []), item]
      const { error } = await sb.from('prescriptions').update({ items: items as unknown as Record<string, string>[] }).eq('id', ultima.id)
      if (error) throw new Error(error.message)
    } else {
      const { orgId } = useEstadoStaff()
      const { error } = await sb.from('prescriptions').insert({ organization_id: orgId.value || '', patient_id: enc.patientId, professional_id: enc.professionalId ?? null, ...docLink(enc), items: [item] as unknown as Record<string, string>[] })
      if (error) throw new Error(error.message)
    }
  } else {
    await agregarMedicamento(enc, { medication: name, dose, route, frequency: '' })
  }
  return (await cargarACuenta(enc, 'medicamento', name, 'medicamento')).mensaje
}

/** Igual a `quickAddExam()` fuera del modo canasta: una orden por examen. */
export async function agregarExamenRapido(enc: EncuentroDocumento, name: string, category: string): Promise<string | undefined> {
  await guardarOrden(enc, [{ name, category }])
  return (await cargarACuenta(enc, 'examen', name, category)).mensaje
}

/** Igual a `saveExamBasket()`: todos los exámenes de la canasta en UNA sola orden (un folio, una fecha), y cada uno a la cuenta. */
export async function guardarCanasta(enc: EncuentroDocumento, items: Array<{ name: string; category: string }>): Promise<string[]> {
  await guardarOrden(enc, items)
  const avisos: string[] = []
  for (const it of items) {
    const m = (await cargarACuenta(enc, 'examen', it.name, it.category)).mensaje
    if (m) avisos.push(m)
  }
  return avisos
}

async function guardarOrden(enc: EncuentroDocumento, items: Array<{ name: string; category: string }>): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('exam_orders').insert({ organization_id: orgId.value || '', patient_id: enc.patientId, ...docLink(enc), professional_id: enc.professionalId ?? null, items: items as unknown as Record<string, string>[] })
  if (error) throw new Error(error.message)
}

/** Igual a `delIndMed()`/`delIndRx()`/`delIndExam()`: quitar desde el carrito. */
export async function quitarDelCarrito(q: ItemCarrito['quitar']): Promise<void> {
  if (q.tipo === 'med') {
    const { error } = await sb.from('medication_orders').delete().eq('id', q.id)
    if (error) throw new Error(error.message)
  } else if (q.tipo === 'orden') {
    const { error } = await sb.from('exam_orders').delete().eq('id', q.id)
    if (error) throw new Error(error.message)
  } else {
    const { data } = await sb.from('prescriptions').select('items').eq('id', q.id).single()
    if (!data) return
    const items = Array.isArray(data.items) ? [...(data.items as ItemRx[])] : []
    items.splice(q.idx, 1)
    const { error } = items.length ? await sb.from('prescriptions').update({ items: items as unknown as Record<string, string>[] }).eq('id', q.id) : await sb.from('prescriptions').delete().eq('id', q.id)
    if (error) throw new Error(error.message)
  }
}

// ---------------------------------------------------------------- paquetes
export interface ItemPaquete {
  name: string
  category: string
  dose?: string
  route?: string
}

export interface Paquete {
  id: string
  name: string
  items: ItemPaquete[]
}

/** Igual a `loadExamPackages()`: son de cada profesional (la base solo devuelve los propios, `ep_all` por `owner_id`). */
export async function cargarPaquetes(): Promise<Paquete[]> {
  const { data, error } = await sb.from('exam_packages').select('id,name,items').order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return ((data as Array<{ id: string; name: string; items: unknown }>) || []).map((p) => ({ id: p.id, name: p.name, items: Array.isArray(p.items) ? (p.items as ItemPaquete[]) : [] }))
}

/** Igual a `savePackage()`. `owner_id` lo pone la base (`auth.uid()`). */
export async function guardarPaquete(id: string | null, name: string, items: ItemPaquete[]): Promise<void> {
  const { orgId } = useEstadoStaff()
  const payload = { organization_id: orgId.value || '', name, items: items as unknown as Record<string, string>[] }
  const { error } = id ? await sb.from('exam_packages').update(payload).eq('id', id) : await sb.from('exam_packages').insert(payload)
  if (error) throw new Error(error.message)
}

export async function eliminarPaquete(id: string): Promise<void> {
  const { error } = await sb.from('exam_packages').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
