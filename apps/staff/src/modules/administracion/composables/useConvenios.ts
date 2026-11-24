import { computed, ref } from 'vue'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import { tienePermiso } from '../../../core/roleAccess'
import { cambiosParaGuardar, filasDesde, type ConvenioGuardado, type FilaConvenio, type Prevision, type TarifaGuardada } from '../convenios'

/**
 * Convenios de la clínica con cada previsión y la tarifa de la consulta para cada una (`convenios`,
 * `tarifas_prevision`). De ahí sale el precio que ve el paciente al elegir su previsión (`tarifa_consulta`).
 */
const previsiones = ref<Prevision[]>([])
const convenios = ref<ConvenioGuardado[]>([])
const tarifas = ref<TarifaGuardada[]>([])
const filas = ref<FilaConvenio[]>([])
const moneda = ref('USD')
const cargando = ref(false)
const guardando = ref(false)

export function useConvenios() {
  const puedeEditar = computed(() => tienePermiso('precios_editar'))

  async function cargar(): Promise<void> {
    const { org, orgId } = useEstadoStaff()
    const pais = org.value?.country_code || 'VE'
    cargando.value = true
    try {
      const [p, c, t] = await Promise.all([
        sb.from('previsiones').select('codigo,nombre,tipo,country_code').eq('country_code', pais).order('orden'),
        sb.from('convenios').select('prevision,activo').eq('organization_id', orgId.value || ''),
        sb.from('tarifas_prevision').select('id,prevision,professional_id,precio,moneda').eq('organization_id', orgId.value || ''),
      ])
      previsiones.value = (p.data as Prevision[]) || []
      convenios.value = (c.data as ConvenioGuardado[]) || []
      tarifas.value = ((t.data as TarifaGuardada[]) || []).map((x) => ({ ...x, precio: Number(x.precio) }))
      moneda.value = tarifas.value[0]?.moneda || (pais === 'CL' ? 'CLP' : 'USD')
      filas.value = filasDesde(previsiones.value, convenios.value, tarifas.value)
    } finally {
      cargando.value = false
    }
  }

  function nombre(codigo: string): string {
    return previsiones.value.find((p) => p.codigo === codigo)?.nombre || codigo
  }

  async function guardar(): Promise<{ ok: boolean; error?: string; cambios?: number }> {
    const { orgId } = useEstadoStaff()
    const org = orgId.value || ''
    const c = cambiosParaGuardar(filas.value, convenios.value, tarifas.value, moneda.value, nombre)
    if (c.errores.length) return { ok: false, error: c.errores[0] }
    guardando.value = true
    try {
      for (const x of c.convenios) {
        const { error } = await sb.from('convenios').upsert({ organization_id: org, prevision: x.prevision, activo: x.activo, updated_at: new Date().toISOString() })
        if (error) throw error
      }
      if (c.borrar.length) {
        const { error } = await sb.from('tarifas_prevision').delete().in('id', c.borrar)
        if (error) throw error
      }
      for (const x of c.actualizar) {
        const { error } = await sb.from('tarifas_prevision').update({ precio: x.precio, moneda: x.moneda, updated_at: new Date().toISOString() }).eq('id', x.id)
        if (error) throw error
      }
      if (c.insertar.length) {
        const { error } = await sb.from('tarifas_prevision').insert(c.insertar.map((x) => ({ ...x, organization_id: org })))
        if (error) throw error
      }
      await cargar()
      return { ok: true, cambios: c.convenios.length + c.borrar.length + c.actualizar.length + c.insertar.length }
    } catch (e) {
      await cargar()
      return { ok: false, error: e instanceof Error ? e.message : (e as { message?: string })?.message || 'No se pudo guardar' }
    } finally {
      guardando.value = false
    }
  }

  return { previsiones, filas, moneda, cargando, guardando, puedeEditar, cargar, guardar, nombre }
}
