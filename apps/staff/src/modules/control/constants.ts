/** Igual a `kindName` de index.html:5957 — nombre visible de cada tipo de solicitud. */
export const KIND_NOMBRE: Record<string, string> = {
  cita_seguimiento: 'Cita de seguimiento',
  informe: 'Informe médico',
  refill: 'Renovación de receta médica',
  telemedicina: 'Telemedicina',
  historial: 'Acceso al historial completo',
  control: 'Control o seguimiento médico',
}

/** Igual al motivo armado en `agendarControl()`, index.html:5982-5985 — distinto de `KIND_NOMBRE` (ese es para mostrar, este va al campo "motivo" de la cita). */
export const MOTIVO_AGENDAR: Record<string, string> = {
  control: 'Control solicitado por el paciente',
  refill: 'Renovación de receta solicitada por el paciente',
  telemedicina: 'Teleconsulta solicitada por el paciente',
}
