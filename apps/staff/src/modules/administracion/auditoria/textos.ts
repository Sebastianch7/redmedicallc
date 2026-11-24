/**
 * Cómo se lee cada fila de `audit_log` — igual a `AUDIT_LABELS`/
 * `AUDIT_TABLAS`/`auditTexto()` de index.html:10489-10537. Devuelve texto
 * plano (el componente lo muestra con interpolación, sin `v-html`).
 */
export const AUDIT_LABELS: Record<string, string> = {
  abrir_historia: 'Abrió historia clínica',
  crear_consulta: 'Registró consulta',
  modificar_consulta: 'Modificó consulta',
  crear_evolucion: 'Agregó evolución médica',
  crear_enfermeria: 'Agregó evolución de enfermería',
  crear_anamnesis: 'Agregó anamnesis',
  crear_examen_fisico: 'Agregó examen físico',
  crear_procedimiento: 'Registró procedimiento',
  crear_tratamiento: 'Indicó tratamiento',
  crear_indicaciones_alta: 'Escribió indicaciones de alta',
  autorizar_portal: 'Decidió sobre un acceso al portal',
  portal_ver_ficha: 'El paciente abrió su ficha desde el portal',
  receta_emitida_con_alerta: '⚠ Emitió una receta pese a la alerta de seguridad',
  agendar_cita: 'Agendó una cita',
  ingreso_urgencia: 'Ingresó un paciente a urgencias',
  ingreso_hospital: 'Hospitalizó a un paciente',
  ver_consulta: 'Abrió una consulta registrada',
  ver_urgencia: 'Abrió una ficha de urgencias',
  ver_hospitalizacion: 'Abrió una ficha de hospitalización',
  ver_resultados: 'Consultó resultados de exámenes',
  ver_chat_y_antecedentes: 'Abrió el chat con antecedentes del paciente',
  clave_jefatura_incorrecta: 'Intento fallido de entrar al panel de dirección',
  cambiar_clave_jefatura: 'Cambió la clave del panel de dirección',
  quitar_clave_jefatura: 'Quitó la clave del panel de dirección',
  resolver_solicitud: 'Agendó la hora pedida por el paciente',
}

export const AUDIT_TABLAS: Record<string, string> = {
  patients: 'la ficha del paciente',
  appointments: 'una cita',
  consultations: 'una consulta',
  clinical_notes: 'una nota clínica',
  prescriptions: 'una receta',
  exam_orders: 'una orden de exámenes',
  exam_results: 'un resultado',
  er_visits: 'una atención de urgencias',
  vital_signs: 'signos vitales',
  medication_orders: 'una indicación de medicamento',
  admissions: 'una hospitalización',
  surgeries: 'una cirugía',
  nursing_scales: 'una escala de enfermería',
  nursing_catheters: 'un catéter',
  fluid_balance: 'el balance hídrico',
  patient_antecedents: 'un antecedente',
  patient_messages: 'un mensaje con el paciente',
  patient_requests: 'una solicitud del paciente',
  billing_charges: 'un cargo',
  cash_movements: 'un movimiento de caja',
  professionals: 'un profesional',
  profiles: 'un usuario del sistema',
  patient_accounts: 'una cuenta de paciente',
  patient_links: 'un acceso al portal',
  uci_patients: 'un paciente de UCI',
  uci_movements: 'un movimiento de UCI',
  // Tablas que el original no tenía en la lista (aparecían con su nombre técnico).
  intentos_clave: 'un intento de clave de dirección',
  inventory: 'un ítem de inventario',
  inventory_lots: 'un lote de farmacia',
  price_list: 'un precio',
  certificates: 'un certificado',
  roles: 'un rol',
  rol_permisos: 'un permiso de rol',
  notificaciones_salientes: 'un aviso de WhatsApp',
}

const VERBOS: Record<string, string> = { crear: 'Creó', modificar: 'Modificó', borrar: 'Eliminó' }

export interface TextoAuditoria {
  texto: string
  /** Para "Modificó X": los campos que cambiaron (sale de `detail = "campos: ..."`). */
  campos?: string
}

export function textoAuditoria(a: { action: string | null; detail: string | null }): TextoAuditoria {
  const action = a.action || ''
  if (AUDIT_LABELS[action]) return { texto: AUDIT_LABELS[action] }
  const m = /^(crear|modificar|borrar)_(.+)$/.exec(action)
  if (m) {
    const cosa = AUDIT_TABLAS[m[2]] || m[2].replace(/_/g, ' ')
    const campos = m[1] === 'modificar' && a.detail && a.detail.startsWith('campos: ') ? a.detail.slice(8) : undefined
    return { texto: VERBOS[m[1]] + ' ' + cosa, campos }
  }
  return { texto: a.detail || action || '—' }
}
