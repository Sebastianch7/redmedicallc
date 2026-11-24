import type { CategoriaExamen, Disposition, EstadoMedicamento, SeveridadInteraccion, TipoEscala, TipoNota, TriageLevel } from './types'

/** Igual a `ESI` de index.html:5834-5840. */
export const ESI: Record<TriageLevel, { color: string; sub: string }> = {
  1: { color: '#dc2626', sub: 'Reanimación' },
  2: { color: '#ea7a1c', sub: 'Emergencia' },
  3: { color: '#e0a800', sub: 'Urgencia' },
  4: { color: '#16a34a', sub: 'Menos urgente' },
  5: { color: '#2f74d0', sub: 'No urgente' },
}

/** Igual a `ESI_LBL` de index.html:6802. */
export const ESI_LBL: Record<TriageLevel, string> = {
  1: 'ESI 1 · Reanimación',
  2: 'ESI 2 · Emergencia',
  3: 'ESI 3 · Urgencia',
  4: 'ESI 4 · Menor',
  5: 'ESI 5 · No urgente',
}

/**
 * Colores de los botones grandes de ESI en el Categorizador — igual a los
 * `style="--e:..."` inline de index.html:6721-6725. Son distintos de los
 * colores de `ESI` de arriba (usados en el tablero y sus badges) —
 * inconsistencia real del original entre las dos pantallas, no unificada acá.
 */
export const ESI_BTN_COLOR: Record<TriageLevel, string> = {
  1: '#e03b3b',
  2: '#e8825f',
  3: '#e5b53a',
  4: '#4a9e5e',
  5: '#0f4d3d',
}

/** Igual a `DISPO` de index.html:5841. */
export const DISPO: Record<Disposition, string> = {
  domicilio: 'Domicilio',
  hospitalizado: 'Hospitalizado',
  control: 'Control',
  derivado: 'Derivado',
  retiro_voluntario: 'Retiro voluntario',
  fallecido: 'Fallecido',
}

/**
 * Igual a `NOTE_LABELS` de index.html:6885, completo (7 tipos). Se usa solo
 * para el texto de auditoría (`useNotas.ts`), no como label visible.
 * **Corrección de bug preexistente** (2026-09-06): `evolucion` decía
 * "evolución" acá; el original dice "evolución médica" — se corrige de paso
 * al agregar `procedimiento`/`enfermeria`, que faltaban por completo.
 */
export const NOTE_LABELS: Record<TipoNota, string> = {
  anamnesis: 'anamnesis',
  examen_fisico: 'examen físico',
  evolucion: 'evolución médica',
  enfermeria: 'evolución de enfermería',
  procedimiento: 'procedimiento / muestra',
  tratamiento: 'tratamiento',
  indicaciones_alta: 'indicaciones al alta',
}

/** Igual a `EXAM_CATS` de index.html:7900-7911. */
export const EXAM_CATS: Record<CategoriaExamen, string> = {
  laboratorio: 'Laboratorio',
  imagenologia: 'Imagenología',
  anatomia_patologica: 'Anatomía patológica',
  cardiologia: 'Cardiología',
  broncopulmonar: 'Broncopulmonar',
  oftalmologia: 'Oftalmología',
  otorrinolaringologia: 'Otorrinolaringología',
  ginecologia: 'Ginecología',
  neurologia: 'Neurología',
  otros: 'Otros',
}

/** Igual a `CHARGE_CATS` de index.html:8503 — categorías de `billing_charges`, usadas por la pestaña Cuentas. */
export const CHARGE_CATS: Record<string, string> = {
  laboratorio: 'Laboratorio',
  imagenologia: 'Imagenología',
  medicamento: 'Medicamentos',
  otros: 'Otros',
  interconsulta: 'Interconsultas',
  cirugia: 'Cirugías',
  procedimiento: 'Procedimientos',
  insumo: 'Insumos',
  pension: 'Pensión',
  honorario: 'Honorarios',
}

/** Igual a `RX_SEV` de index.html:5571 — colores por severidad de interacción en la alerta de `rxRevisar()`. */
export const RX_SEV: Record<SeveridadInteraccion, { c: string; bg: string; t: string }> = {
  grave: { c: '#a11', bg: '#fde8e6', t: 'GRAVE' },
  moderada: { c: '#8a5300', bg: '#fff4d6', t: 'MODERADA' },
  leve: { c: '#14654f', bg: '#e7f0ec', t: 'LEVE' },
}

/** Igual a `MED_ST` de index.html:7230. */
export const MED_ST: Record<EstadoMedicamento, string> = {
  pendiente: 'Pendiente',
  administrado: 'Administrado',
  suspendido: 'Suspendido',
}

/** Especialidades para pedir una interconsulta — igual a index.html:6841. */
export const ESPECIALIDADES_INTERCONSULTA = [
  'Medicina Interna',
  'Cardiología',
  'Cirugía General',
  'Traumatología',
  'Neurología',
  'Ginecología',
  'Urología',
  'Pediatría',
  'Psiquiatría',
  'Anestesiología',
  'Nefrología',
  'Gastroenterología',
  'Otorrinolaringología',
  'Oftalmología',
]

/** Igual a `SCALE_INFO` de index.html:7672-7675. */
export const SCALE_INFO: Record<TipoEscala, { label: string; max: number; risk: (score: number) => { t: string; c: string } }> = {
  downton: {
    label: 'Downton (riesgo de caídas)',
    max: 11,
    risk: (s) => (s >= 3 ? { t: 'ALTO RIESGO', c: '#e03b3b' } : { t: 'RIESGO BAJO', c: '#1c7a4a' }),
  },
  braden: {
    label: 'Braden (riesgo de úlceras por presión)',
    max: 23,
    risk: (s) => (s <= 12 ? { t: 'ALTO RIESGO', c: '#e03b3b' } : s <= 14 ? { t: 'RIESGO MODERADO', c: '#d98324' } : { t: 'RIESGO BAJO', c: '#1c7a4a' }),
  },
}

/** Igual al `<select id="cat-type">` de `openCatheterModal()` (index.html:7754-7756). */
export const TIPOS_CATETER = [
  'Vía venosa periférica (VVP)',
  'Catéter venoso central (CVC)',
  'Sonda vesical (Foley)',
  'Sonda nasogástrica (SNG)',
  'Línea arterial',
  'Drenaje',
  'Oxígeno (bigotera/máscara)',
  'Otro',
]
