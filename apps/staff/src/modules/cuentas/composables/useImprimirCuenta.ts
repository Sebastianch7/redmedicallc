import { fmtDate } from '@redmedica/date-utils'
import { useEstadoStaff } from '../../../core/estado'
import { imprimirEnPapel } from '../../../core/imprimir'
import { tienePermiso } from '../../../core/roleAccess'
import { cargarCabeceraAdmision, cargarCabeceraUrgencia, cargarCargos } from '../api'
import { cuentaHtml } from '../impresion'

const SIN_PERMISO = 'Las cuentas médicas son de dirección o caja. Sin ese permiso saldría una cuenta en cero.'

/** Igual a `printCuenta(admId, detailed)` y `printCuentaER(erId, detailed)` de index.html:10099-10170. Devuelve el error a mostrar, o `null` si imprimió. */
export function useImprimirCuenta() {
  const { org } = useEstadoStaff()
  const organizacion = () => ({ name: org.value?.name, address: org.value?.address, phone: org.value?.phone, rif: org.value?.rif })

  async function imprimirCuentaAdmision(admId: string, detallada: boolean): Promise<string | null> {
    if (!tienePermiso('caja_ver')) return SIN_PERMISO
    const a = await cargarCabeceraAdmision(admId)
    if (!a) return 'No se pudo cargar'
    let cargos
    try {
      cargos = await cargarCargos({ admissionId: admId })
    } catch (e) {
      return 'No se pudieron leer los cargos: ' + (e instanceof Error ? e.message : '')
    }
    const p = a.patients || { name: '', document: null, birthdate: null }
    const ingreso: Array<[string, string]> = [
      ['Ingreso', fmtDate(a.admitted_at)],
      ['Alta', a.discharged_at ? fmtDate(a.discharged_at) : '—'],
    ]
    if (a.insurance) ingreso.push(['Previsión', a.insurance])
    imprimirEnPapel(
      cuentaHtml({
        titulo: 'Cuenta médica',
        organizacion: organizacion(),
        paciente: p,
        datosIngreso: ingreso,
        cargos,
        detallada,
        pie: `Documento emitido por ${org.value?.name || 'la clínica'} para fines de cobro / presentación ante aseguradora. Los montos sin precio configurado se muestran en 0.`,
      })
    )
    return null
  }

  async function imprimirCuentaUrgencia(erId: string, detallada: boolean): Promise<string | null> {
    if (!tienePermiso('caja_ver')) return SIN_PERMISO
    const v = await cargarCabeceraUrgencia(erId)
    if (!v) return 'No se pudo cargar'
    let cargos
    try {
      cargos = await cargarCargos({ erVisitId: erId })
    } catch (e) {
      return 'No se pudieron leer los cargos: ' + (e instanceof Error ? e.message : '')
    }
    imprimirEnPapel(
      cuentaHtml({
        titulo: 'Cuenta de urgencia',
        organizacion: organizacion(),
        paciente: v.patients || { name: '', document: null, birthdate: null },
        datosIngreso: [['Ingreso a urgencia', fmtDate(v.arrived_at)]],
        cargos,
        detallada,
        pie: `Documento emitido por ${org.value?.name || 'la clínica'} para fines de cobro / presentación ante aseguradora.`,
      })
    )
    return null
  }

  return { imprimirCuentaAdmision, imprimirCuentaUrgencia }
}
