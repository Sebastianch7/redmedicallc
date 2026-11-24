import type { EstadoCirugia, SegmentoFisico, TipoAntecedente } from './types'

/** Igual a `ANT_KINDS` de index.html:7732. */
export const ANT_KINDS: Record<TipoAntecedente, string> = {
  ALERGIAS: 'Alergias',
  MORBIDOS: 'Antecedentes mórbidos',
  QUIRURGICOS: 'Antecedentes quirúrgicos',
  MEDICAMENTOS: 'Medicamentos habituales',
  HABITOS: 'Hábitos',
  FAMILIARES: 'Antecedentes familiares',
  GINECO: 'Gineco-obstétricos',
  OTROS: 'Otros',
}

/** Igual al array literal de `segKeys`/el examen segmentario de `pane-ingreso` (index.html:8297). */
export const SEGMENTOS_FISICOS: Array<[SegmentoFisico, string]> = [
  ['cabeza', 'Cabeza'],
  ['isocoria', 'Isocoria'],
  ['rfm', 'R.F.M.'],
  ['piel', 'Piel'],
  ['cuello', 'Cuello'],
  ['extremidades', 'Extremidades'],
  ['torax', 'Tórax'],
  ['corazon', 'Corazón'],
  ['pulmones', 'Pulmones'],
  ['mamas', 'Mamas'],
  ['abdomen', 'Abdomen'],
  ['hernias', 'Hernias'],
  ['neurologico', 'Neurológico'],
  ['tacto_ginecologico', 'Tacto ginecológico'],
  ['tacto_rectal', 'Tacto rectal'],
]

/** Igual a `SURG_ST` de index.html:8533. */
export const SURG_ST: Record<EstadoCirugia, string> = {
  programada: 'Programada',
  realizada: 'Realizada',
  suspendida: 'Suspendida',
}

/** Igual al color de fondo del badge de estado en `loadSurgeries()` (index.html:8540). */
export const SURG_ST_COLOR: Record<EstadoCirugia, string> = {
  programada: '#0f4d3d',
  realizada: '#1c7a4a',
  suspendida: '#e03b3b',
}

/** Igual al `<select id="ep-dest">`/destino de alta de `pane-epicrisis` (index.html:8397). */
export const DESTINO_ALTA = ['Domicilio', 'Traslado', 'Fallecido'] as const
