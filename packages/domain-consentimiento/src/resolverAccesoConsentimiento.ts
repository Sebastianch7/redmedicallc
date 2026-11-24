/**
 * Fila real de `portal_mis_permisos` (portal.html:1605-1636) — el RPC que
 * lista, por institución, si el paciente ya puede ver ahí su información.
 */
export interface ConsentimientoInstitucion {
  clinica: string
  ciudad?: string
  link: string
  firmado: boolean
  fecha_firma?: string
  institucion_habilitada: boolean
  estado: 'activo' | string
  alcance?: 'historia_y_examenes' | 'solo_examenes' | 'solo_identificacion' | string
  medio?: 'papel_firmado' | 'firma_electronica' | 'firma_en_pantalla' | string
  version?: string
}

export type EstadoConsentimiento = 'sin_acuerdo' | 'falta_firma' | 'esperando' | 'autorizado'

export interface AccesoConsentimiento {
  estado: EstadoConsentimiento
  etiqueta: string
  /** Solo cuando está autorizado tiene sentido ofrecer "Retirar mi permiso". */
  puedeRetirar: boolean
}

/**
 * Un solo lugar de verdad para "¿puede esta institución mostrarme mi
 * información?" — igual a la lógica de `cargarPermisos()` en
 * portal.html:1614-1619 (ver PLAN_MIGRACION.md §5, riesgo alto: hoy esto se
 * recalcula distinto en varios lugares del archivo).
 *
 * El orden de las comprobaciones importa y no es intercambiable — cada rama
 * excluye a la siguiente:
 *   1. Sin acuerdo institucional → nada de lo suyo se muestra, sin importar
 *      si el paciente ya firmó su parte.
 *   2. Acuerdo sí, pero el paciente no firmó → falta su firma.
 *   3. Firmado + institución habilitada, pero el vínculo todavía no está
 *      `activo` → esperando que la clínica lo confirme.
 *   4. Las tres condiciones a la vez → autorizado (y ahí sí se puede
 *      retirar el permiso).
 */
export function resolverAccesoConsentimiento(c: ConsentimientoInstitucion): AccesoConsentimiento {
  if (!c.institucion_habilitada) {
    return { estado: 'sin_acuerdo', etiqueta: 'Institución sin acuerdo', puedeRetirar: false }
  }
  if (!c.firmado) {
    return { estado: 'falta_firma', etiqueta: 'Falta tu firma', puedeRetirar: false }
  }
  if (c.estado !== 'activo') {
    return { estado: 'esperando', etiqueta: 'Esperando a la clínica', puedeRetirar: false }
  }
  return { estado: 'autorizado', etiqueta: 'Autorizado', puedeRetirar: true }
}
