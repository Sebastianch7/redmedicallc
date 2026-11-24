import type { AdmTabId, EstadoLote } from './types'

/** Igual a `PRECIO_CATS` de index.html:9421-9423. */
export const PRECIO_CATS: Record<string, string> = {
  consulta: 'Consulta',
  laboratorio: 'Laboratorio',
  imagen: 'Imagen',
  procedimiento: 'Procedimiento',
  medicamento: 'Medicamento',
  insumo: 'Insumo',
  hospitalizacion: 'Hospitalización',
  servicio: 'Servicio',
  otro: 'Otro',
}

/** Igual a `F_EST` de index.html:10247-10252. */
export const F_EST: Record<EstadoLote, { t: string; c: string; bg: string }> = {
  vencido: { t: 'Vencido', c: '#a01c1c', bg: '#fdeaea' },
  por_vencer: { t: 'Por vencer', c: '#8a5300', bg: '#fff4d6' },
  ok: { t: 'Vigente', c: '#0f6b3a', bg: '#e6f4ea' },
  sin_fecha: { t: 'Sin fecha', c: '#5f6b7a', bg: '#eef1f5' },
}

/** Igual a `PAY_LABELS` de index.html:10612 (formas de pago de un movimiento de caja). */
export const PAY_LABELS: Record<string, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  pago_movil: 'Pago móvil',
  tarjeta: 'Tarjeta',
  divisas: 'Divisas',
  zelle: 'Zelle',
  otro: 'Otro',
}

/** Igual a `PAGO_METODO` de index.html:8862 ("Adónde paga el paciente" — distinto de `PAY_LABELS`, que es para la caja interna). */
export const PAGO_METODO: Record<string, string> = { zelle: 'Zelle', binance: 'Binance', pago_movil: 'Pago Móvil', transferencia: 'Transferencia' }

/** Igual a `PLINK_ESTADO` de index.html:9749-9753. */
export const PLINK_ESTADO: Record<string, { t: string; c: string; bg: string }> = {
  pendiente: { t: 'Esperando autorización', c: '#b26a00', bg: '#fff4d6' },
  activo: { t: 'Acceso autorizado', c: '#0b6b3a', bg: '#e3f5ea' },
  revocado: { t: 'Acceso revocado', c: '#a11', bg: '#fde8e6' },
}

/** Igual a `CONS_ALCANCE` de index.html:9757-9761. */
export const CONS_ALCANCE: Record<string, { t: string; d: string }> = {
  historia_y_examenes: { t: 'Historia clínica y exámenes', d: 'Todo el registro clínico' },
  solo_examenes: { t: 'Solo exámenes', d: 'Únicamente resultados de laboratorio e imágenes' },
  solo_identificacion: { t: 'Solo identificación', d: 'Datos de contacto y agenda, nada clínico' },
}

/** Igual a `CONS_MEDIO` de index.html:9762-9766. */
export const CONS_MEDIO: Record<string, string> = {
  papel_firmado: 'Papel firmado y archivado',
  firma_electronica: 'Firma electrónica',
  firma_en_pantalla: 'Firmado en pantalla en el mostrador',
}

/** Igual a `CAMPOS_COBRO` de index.html:8944-8952: qué datos pide cada método de cobro. */
export const CAMPOS_COBRO: Record<string, Array<[string, string, string]>> = {
  zelle: [
    ['correo', 'Correo de Zelle', 'ejemplo@correo.com'],
    ['titular', 'A nombre de', 'Nombre y apellido'],
  ],
  binance: [
    ['id_binance', 'ID de Binance', '123456789'],
    ['alias', 'Alias o nombre', 'Como te encuentran'],
  ],
  pago_movil: [
    ['banco', 'Banco', 'Banesco'],
    ['telefono', 'Teléfono', '0414-1234567'],
    ['cedula_rif', 'Cédula o RIF', 'V-12345678'],
  ],
}

/**
 * Igual al riel `.adm-sidebar` de index.html:1620-1641 (mismo orden, mismo
 * ícono, mismo texto). `pagos`/`cobros` no tienen panel propio en el
 * original — sus botones abren un modal aparte (`openPagos()`/
 * `openCuentasCobro()`, T4.adm.4/T4.adm.3) en vez de cambiar de pestaña de
 * contenido; acá se marcan con `modal: true` para que el componente sepa no
 * tratarlos como el resto.
 */
export const ADM_TAB_DEFS: Array<{ id: AdmTabId; label: string; icon: string; modal?: true }> = [
  { id: 'inicio', label: 'Inicio', icon: 'grafico' },
  { id: 'cuentas', label: 'Cuentas médicas', icon: 'dinero' },
  { id: 'usuarios', label: 'Crear usuario', icon: 'persona' },
  { id: 'finanzas', label: 'Finanzas', icon: 'dinero' },
  { id: 'pagos', label: 'Pagos por verificar', icon: 'factura', modal: true },
  { id: 'cobros', label: 'Adónde paga el paciente', icon: 'caja', modal: true },
  { id: 'diario', label: 'Diario', icon: 'agenda' },
  { id: 'suspensiones', label: 'Suspensiones', icon: 'prohibido' },
  { id: 'pacientes', label: 'Pacientes', icon: 'gente' },
  { id: 'portal', label: 'Accesos al portal', icon: 'enlace' },
  { id: 'crecer', label: 'Crecimiento', icon: 'grafico' },
  { id: 'marketing', label: 'Marketing', icon: 'megafono' },
  { id: 'metas', label: 'Metas', icon: 'diana' },
  { id: 'kpis', label: 'KPIs', icon: 'grafico' },
  { id: 'rendimiento', label: 'Rendimiento de agenda', icon: 'agenda' },
  { id: 'precios', label: 'Lista de precios', icon: 'dinero' },
  { id: 'listo', label: '¿Listos para atender?', icon: 'semaforo' },
  { id: 'farmacia', label: 'Farmacia', icon: 'receta' },
  { id: 'inventario', label: 'Inventario', icon: 'caja' },
  { id: 'confirmar', label: 'Confirmar', icon: 'tilde' },
  { id: 'auditoria', label: 'Auditoría', icon: 'buscar' },
  // No existe en el original — funcionalidad nueva (PLAN_WHATSAPP_META.md §8), va al final para no correr el orden de los 21 que sí mirroreamos.
  { id: 'avisos', label: 'Avisos de WhatsApp', icon: 'whatsapp' },
  { id: 'estadistica', label: 'Estadístico mensual', icon: 'grafico' },
  { id: 'rangos', label: 'Rangos de laboratorio', icon: 'receta' },
]
