/**
 * El "encuentro clínico" actual — igual a la variable global `enc` de
 * index.html:6582 (`{kind:'er'|'adm', id, patientId, professionalId}`),
 * usada por decenas de pantallas de `urgencia`/`hospitalizacion`
 * (medicamentos, exámenes, notas clínicas, signos vitales, escalas de
 * enfermería, catéteres, cirugías, balance hídrico...) para saber en qué
 * fila de `er_visits`/`admissions` hay que enganchar cada inserción. Acá no
 * hay variable global mutable: cada composable/componente que necesite el
 * encuentro activo lo trae explícito, y `encCol()`/`encLink()` lo reciben
 * como parámetro en vez de leerlo de un estado ambiente — mismo criterio
 * que `layout.ts` de `modules/agenda` (funciones puras, sin estado propio).
 */
export interface Encuentro {
  kind: 'er' | 'adm'
  id: string
  patientId: string
  professionalId?: string | null
}

/** Igual a `encCol()` de index.html:6583: qué columna de FK corresponde según el tipo de encuentro. */
export function encCol(enc: Encuentro): 'admission_id' | 'er_visit_id' {
  return enc.kind === 'adm' ? 'admission_id' : 'er_visit_id'
}

export interface EncuentroLink {
  admission_id: string | null
  er_visit_id: string | null
}

/**
 * Igual a `encLink()` de index.html:6584: el objeto para hacer spread en un
 * `insert()`, con la otra columna explícitamente en `null` — la
 * **exclusión mutua** es la razón de ser de esta función completa: una fila
 * de `prescriptions`/`exam_orders`/`medication_orders`/etc. nunca puede
 * quedar enganchada a una urgencia Y a una hospitalización a la vez.
 */
export function encLink(enc: Encuentro): EncuentroLink {
  return enc.kind === 'adm' ? { admission_id: enc.id, er_visit_id: null } : { er_visit_id: enc.id, admission_id: null }
}

/**
 * Encuentro al que se puede enganchar un **documento clínico** (receta, orden
 * de examen): además de urgencia/hospitalización, la consulta ambulatoria —
 * igual a `saveExam()`/`saveRx()` de index.html:5666, que con `consultId`
 * guardan `{consultation_id, er_visit_id:null, admission_id:null}`. Tipo
 * aparte de `Encuentro` a propósito: solo `prescriptions`/`exam_orders`/
 * `certificates` tienen `consultation_id`, así que el compilador impide
 * pasar una consulta a signos vitales, notas, escalas, etc.
 */
export type EncuentroDocumento = Encuentro | { kind: 'consulta'; id: string; patientId: string; professionalId?: string | null }

export interface DocumentoLink extends EncuentroLink {
  consultation_id: string | null
}

/** Igual a `encCol()`, ampliado a la consulta. */
export function docCol(enc: EncuentroDocumento): 'admission_id' | 'er_visit_id' | 'consultation_id' {
  return enc.kind === 'consulta' ? 'consultation_id' : encCol(enc)
}

/** Igual a `encLink()`, ampliado a la consulta: siempre las tres columnas, exactamente una con valor. */
export function docLink(enc: EncuentroDocumento): DocumentoLink {
  if (enc.kind === 'consulta') return { consultation_id: enc.id, admission_id: null, er_visit_id: null }
  return { consultation_id: null, ...encLink(enc) }
}
