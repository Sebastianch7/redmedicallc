import { computed, reactive, ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import { ymd } from '../../agenda/fechaCalendario'
import { fmtMoney, numOrNull } from '../helpers'
import { actualizarTasaOrg, eliminarMovimientoCaja, guardarMovimientoCaja } from '../api'

const modalAbierto = ref(false)
const form = reactive({
  kind: 'ingreso' as 'ingreso' | 'egreso',
  method: 'efectivo',
  currency: 'USD' as 'USD' | 'VES',
  amount: '',
  rate: '',
  concept: '',
  category: '',
  date: '',
  patientId: '',
  professionalId: '',
})

/**
 * "Registrar movimiento de caja" — igual a `openCajaAdd()`/`cjRecalc()`/
 * `saveCaja()` de index.html:10629-10688. La conversión USD/VES: si la
 * moneda cargada es VES, `amount_usd` se calcula dividiendo por la tasa (y
 * es obligatoria); si es USD, `amount_usd` es el mismo monto. Si la tasa
 * cambió respecto a la guardada en la organización, se actualiza ahí
 * también — mismo efecto secundario que el original (así el próximo
 * movimiento ya la trae precargada).
 */
/** Sube cada vez que se guarda un movimiento: Finanzas (y lo que muestre caja) se recarga al verlo cambiar, igual a `saveCaja()` → `loadAdmin()` del original. */
const versionCaja = ref(0)

export function useCaja() {
  const { orgId, org } = useEstadoStaff()

  function abrir(): void {
    form.kind = 'ingreso'
    form.method = 'efectivo'
    form.currency = 'USD'
    form.amount = ''
    form.rate = org.value?.usd_rate != null ? String(org.value.usd_rate) : ''
    form.concept = ''
    form.category = ''
    form.date = ymd(new Date())
    form.patientId = ''
    form.professionalId = ''
    modalAbierto.value = true
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  /** Igual a `cjRecalc()` de index.html:10661-10669. */
  const equivalente = computed(() => {
    const amt = numOrNull(form.amount) || 0
    const rate = numOrNull(form.rate) || 0
    if (!amt) return ''
    if (form.currency === 'USD') return rate ? `≈ Bs ${fmtMoney(amt * rate)} (a la tasa)` : 'Poné la tasa para ver el equivalente en Bs'
    return rate ? `≈ $${fmtMoney(amt / rate)} (a la tasa)` : 'Poné la tasa del día para convertir a USD'
  })

  async function guardar(): Promise<{ ok: boolean; error?: string }> {
    const amount = numOrNull(form.amount)
    if (amount == null || amount < 0) return { ok: false, error: 'Poné un monto válido' }
    const rate = numOrNull(form.rate)
    let amountUsd = amount
    if (form.currency === 'VES') {
      if (!rate) return { ok: false, error: 'Poné la tasa del día para convertir los Bs a USD' }
      amountUsd = amount / rate
    }
    try {
      await guardarMovimientoCaja({
        kind: form.kind,
        amount,
        currency: form.currency,
        exchangeRate: rate,
        amountUsd,
        payMethod: form.method || null,
        concept: form.concept.trim() || null,
        category: form.category.trim() || null,
        movedAt: form.date || ymd(new Date()),
        patientId: form.patientId || null,
        professionalId: form.professionalId || null,
      })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Error' }
    }
    if (rate && orgId.value && org.value?.usd_rate !== rate) {
      await actualizarTasaOrg(orgId.value, rate)
      if (org.value) org.value.usd_rate = rate
    }
    cerrar()
    versionCaja.value++
    return { ok: true }
  }

  async function eliminar(id: string): Promise<void> {
    await eliminarMovimientoCaja(id)
  }

  return { modalAbierto, form, equivalente, versionCaja, abrir, cerrar, guardar, eliminar }
}
