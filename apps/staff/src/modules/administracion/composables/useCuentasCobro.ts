import { reactive, ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import { CAMPOS_COBRO } from '../constants'
import { alternarCuentaCobro, cargarCuentasCobro, guardarCuentaCobro } from '../api'
import type { CuentaCobro } from '../types'

const modalAbierto = ref(false)
const lista = ref<CuentaCobro[]>([])
const cargando = ref(false)
const metodo = ref<'pago_movil' | 'zelle' | 'binance'>('pago_movil')
const moneda = ref<'VES' | 'USD'>('VES')
const campos = reactive<Record<string, string>>({})
const notas = ref('')
const error = ref('')
const guardando = ref(false)

function limpiarCampos(): void {
  Object.keys(campos).forEach((k) => delete campos[k])
}

/**
 * "Adónde paga el paciente" — igual a `openCuentasCobro()`/`pintarCamposCobro()`/
 * `cargarCuentasCobro()`/`guardarCuentaCobro()`/`alternarCuentaCobro()` de
 * index.html:8954-9048. Se le muestra al paciente al pagar una teleconsulta;
 * cada pago se verifica a mano contra el movimiento real en la cuenta.
 */
export function useCuentasCobro() {
  const { orgId } = useEstadoStaff()

  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      lista.value = await cargarCuentasCobro(orgId.value || '')
    } finally {
      cargando.value = false
    }
  }

  async function abrir(): Promise<void> {
    metodo.value = 'pago_movil'
    moneda.value = 'VES'
    limpiarCampos()
    notas.value = ''
    error.value = ''
    modalAbierto.value = true
    await cargar()
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  function cambiarMetodo(m: 'pago_movil' | 'zelle' | 'binance'): void {
    metodo.value = m
    limpiarCampos()
  }

  /** Igual a `guardarCuentaCobro()` de index.html:9022-9041. */
  async function guardar(): Promise<void> {
    error.value = ''
    const camposDef = CAMPOS_COBRO[metodo.value] || []
    const datos: Record<string, string> = {}
    for (const [k, label] of camposDef) {
      const v = (campos[k] || '').trim()
      if (!v) {
        error.value = `Falta ${label.toLowerCase()}.`
        return
      }
      datos[k] = v
    }
    guardando.value = true
    try {
      await guardarCuentaCobro({ metodo: metodo.value, moneda: moneda.value, datos, instrucciones: notas.value.trim() || null })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo guardar'
      guardando.value = false
      return
    }
    guardando.value = false
    limpiarCampos()
    notas.value = ''
    await cargar()
  }

  async function alternar(id: string, activar: boolean): Promise<void> {
    await alternarCuentaCobro(id, activar)
    await cargar()
  }

  return { modalAbierto, lista, cargando, metodo, moneda, campos, notas, error, guardando, abrir, cerrar, cambiarMetodo, guardar, alternar }
}
