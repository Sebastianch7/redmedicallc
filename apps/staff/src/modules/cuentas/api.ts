import { sb } from '../../core/supabase'
import type { CargoCuenta } from './impresion'

export type OrigenCuenta = { admissionId: string } | { erVisitId: string }

/** Igual a `loadCuenta()`/`loadCuentaER()` (index.html:8462, :6780): los cargos no anulados de una hospitalización o una urgencia. */
export async function cargarCargos(origen: OrigenCuenta): Promise<CargoCuenta[]> {
  let q = sb.from('billing_charges').select('id,category,description,quantity,amount,unit_price,currency,charged_at,status').neq('status', 'anulado')
  q = 'admissionId' in origen ? q.eq('admission_id', origen.admissionId) : q.eq('er_visit_id', origen.erVisitId)
  const { data, error } = await q.order('category', { ascending: true }).order('charged_at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data as unknown as CargoCuenta[]) || []
}

/** Igual a `anularCargo()` de index.html:8487 (el cargo queda en la base como `anulado`, no se borra). */
export async function anularCargo(id: string): Promise<void> {
  const { error } = await sb.from('billing_charges').update({ status: 'anulado' }).eq('id', id)
  if (error) throw new Error(error.message)
}

export interface ResumenCuentaAdmision {
  id: string
  status: string
  admitted_at: string
  paciente: { name: string; document: string | null }
  validado: number
  pendiente: number
  total: number
}

/** Igual a `loadAdminCuentas()` de index.html:10055-10070: una fila por hospitalización con cargos, con lo validado (listo para cobrar) y lo pendiente. */
export async function cargarCuentasAdmisiones(): Promise<ResumenCuentaAdmision[]> {
  const [cargos, adms] = await Promise.all([
    sb.from('billing_charges').select('admission_id,amount,status').neq('status', 'anulado').not('admission_id', 'is', null),
    sb.from('admissions').select('id,status,admitted_at,patients(name,document)').order('admitted_at', { ascending: false }),
  ])
  if (cargos.error) throw new Error(cargos.error.message)
  if (adms.error) throw new Error(adms.error.message)
  const porAdm = new Map<string, { validado: number; pendiente: number; total: number }>()
  for (const c of (cargos.data as Array<{ admission_id: string; amount: number; status: string }>) || []) {
    const a = porAdm.get(c.admission_id) || { validado: 0, pendiente: 0, total: 0 }
    const n = Number(c.amount) || 0
    a.total += n
    if (c.status === 'validado') a.validado += n
    else a.pendiente += n
    porAdm.set(c.admission_id, a)
  }
  return ((adms.data as unknown as Array<{ id: string; status: string; admitted_at: string; patients: { name: string; document: string | null } | null }>) || [])
    .filter((a) => porAdm.has(a.id))
    .map((a) => ({ id: a.id, status: a.status, admitted_at: a.admitted_at, paciente: a.patients || { name: '—', document: null }, ...porAdm.get(a.id)! }))
}

export interface CabeceraAdmision {
  admitted_at: string
  discharged_at: string | null
  insurance: string | null
  patients: { name: string; document: string | null; birthdate: string | null } | null
}

export async function cargarCabeceraAdmision(admId: string): Promise<CabeceraAdmision | null> {
  const { data } = await sb.from('admissions').select('admitted_at,discharged_at,insurance,patients(name,document,birthdate)').eq('id', admId).maybeSingle()
  return (data as unknown as CabeceraAdmision) || null
}

export interface CabeceraUrgencia {
  arrived_at: string
  patients: { name: string; document: string | null; birthdate: string | null } | null
}

export async function cargarCabeceraUrgencia(erId: string): Promise<CabeceraUrgencia | null> {
  const { data } = await sb.from('er_visits').select('arrived_at,patients(name,document,birthdate)').eq('id', erId).maybeSingle()
  return (data as unknown as CabeceraUrgencia) || null
}
