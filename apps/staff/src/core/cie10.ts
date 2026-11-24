/**
 * CIE-10 · diagnósticos codificados (subconjunto frecuente) — igual a `CIE10`
 * de index.html:5193. Mismo catálogo, mismo orden.
 */
export interface Cie10 {
  c: string
  n: string
}

export const CIE10: Cie10[] = [
  { c: 'I10', n: 'Hipertensión esencial (primaria)' },
  { c: 'I11', n: 'Enfermedad cardíaca hipertensiva' },
  { c: 'I20', n: 'Angina de pecho' },
  { c: 'I21', n: 'Infarto agudo de miocardio' },
  { c: 'I48', n: 'Fibrilación y aleteo auricular' },
  { c: 'I50', n: 'Insuficiencia cardíaca' },
  { c: 'I63', n: 'Infarto cerebral (ACV isquémico)' },
  { c: 'I61', n: 'Hemorragia intracerebral (ACV hemorrágico)' },
  { c: 'I64', n: 'Accidente vascular encefálico no especificado' },
  { c: 'I80', n: 'Trombosis y flebitis' },
  { c: 'I83', n: 'Várices de miembros inferiores' },
  { c: 'E11', n: 'Diabetes mellitus tipo 2' },
  { c: 'E10', n: 'Diabetes mellitus tipo 1' },
  { c: 'E14', n: 'Diabetes mellitus no especificada' },
  { c: 'E78', n: 'Trastornos del metabolismo de lipoproteínas (dislipidemia)' },
  { c: 'E66', n: 'Obesidad' },
  { c: 'E03', n: 'Hipotiroidismo' },
  { c: 'E05', n: 'Tirotoxicosis (hipertiroidismo)' },
  { c: 'E86', n: 'Depleción de volumen (deshidratación)' },
  { c: 'E87', n: 'Trastornos hidroelectrolíticos' },
  { c: 'J00', n: 'Rinofaringitis aguda (resfriado común)' },
  { c: 'J02', n: 'Faringitis aguda' },
  { c: 'J03', n: 'Amigdalitis aguda' },
  { c: 'J06', n: 'Infección aguda de vías respiratorias superiores' },
  { c: 'J18', n: 'Neumonía, organismo no especificado' },
  { c: 'J15', n: 'Neumonía bacteriana' },
  { c: 'J20', n: 'Bronquitis aguda' },
  { c: 'J44', n: 'EPOC' },
  { c: 'J45', n: 'Asma' },
  { c: 'J46', n: 'Estado asmático (crisis asmática)' },
  { c: 'J81', n: 'Edema pulmonar' },
  { c: 'A09', n: 'Diarrea y gastroenteritis de presunto origen infeccioso' },
  { c: 'K52', n: 'Gastroenteritis y colitis no infecciosa' },
  { c: 'K21', n: 'Enfermedad por reflujo gastroesofágico' },
  { c: 'K29', n: 'Gastritis y duodenitis' },
  { c: 'K35', n: 'Apendicitis aguda' },
  { c: 'K80', n: 'Colelitiasis' },
  { c: 'K81', n: 'Colecistitis' },
  { c: 'K85', n: 'Pancreatitis aguda' },
  { c: 'K92', n: 'Hemorragia digestiva' },
  { c: 'K40', n: 'Hernia inguinal' },
  { c: 'K56', n: 'Íleo/obstrucción intestinal' },
  { c: 'N39', n: 'Infección de vías urinarias' },
  { c: 'N30', n: 'Cistitis' },
  { c: 'N10', n: 'Pielonefritis aguda' },
  { c: 'N20', n: 'Cálculo renal y ureteral (cólico renal)' },
  { c: 'N18', n: 'Enfermedad renal crónica' },
  { c: 'N17', n: 'Insuficiencia renal aguda' },
  { c: 'N40', n: 'Hiperplasia prostática' },
  { c: 'J440', n: 'EPOC con infección respiratoria aguda' },
  { c: 'R07', n: 'Dolor de garganta y en el pecho' },
  { c: 'R10', n: 'Dolor abdominal y pélvico' },
  { c: 'R51', n: 'Cefalea' },
  { c: 'R50', n: 'Fiebre de origen desconocido' },
  { c: 'R42', n: 'Mareo y desvanecimiento' },
  { c: 'R55', n: 'Síncope y colapso' },
  { c: 'R11', n: 'Náuseas y vómitos' },
  { c: 'R56', n: 'Convulsiones' },
  { c: 'R06', n: 'Anormalidades de la respiración (disnea)' },
  { c: 'R60', n: 'Edema' },
  { c: 'G40', n: 'Epilepsia' },
  { c: 'G43', n: 'Migraña' },
  { c: 'G45', n: 'Accidente isquémico transitorio (AIT)' },
  { c: 'M54', n: 'Dorsalgia / lumbago' },
  { c: 'M25', n: 'Dolor articular' },
  { c: 'M79', n: 'Reumatismo / mialgia' },
  { c: 'M17', n: 'Gonartrosis (artrosis de rodilla)' },
  { c: 'M06', n: 'Artritis reumatoide' },
  { c: 'M10', n: 'Gota' },
  { c: 'F32', n: 'Episodio depresivo' },
  { c: 'F41', n: 'Trastornos de ansiedad' },
  { c: 'F10', n: 'Trastornos por consumo de alcohol' },
  { c: 'F29', n: 'Psicosis no especificada' },
  { c: 'S06', n: 'Traumatismo intracraneal (TEC)' },
  { c: 'S72', n: 'Fractura del fémur' },
  { c: 'S52', n: 'Fractura del antebrazo' },
  { c: 'S82', n: 'Fractura de la pierna' },
  { c: 'S01', n: 'Herida de la cabeza' },
  { c: 'T14', n: 'Traumatismo no especificado' },
  { c: 'T78', n: 'Reacción alérgica / anafilaxia' },
  { c: 'B34', n: 'Infección viral no especificada' },
  { c: 'B54', n: 'Paludismo (malaria) no especificado' },
  { c: 'A90', n: 'Dengue clásico' },
  { c: 'A91', n: 'Dengue hemorrágico' },
  { c: 'U07', n: 'COVID-19' },
  { c: 'A41', n: 'Sepsis' },
  { c: 'B24', n: 'VIH/SIDA' },
  { c: 'D64', n: 'Anemia' },
  { c: 'D50', n: 'Anemia por deficiencia de hierro' },
  { c: 'D69', n: 'Púrpura / trastornos hemorrágicos' },
  { c: 'O80', n: 'Parto único espontáneo' },
  { c: 'O21', n: 'Vómitos excesivos del embarazo' },
  { c: 'O03', n: 'Aborto espontáneo' },
  { c: 'N93', n: 'Hemorragia uterina anormal' },
  { c: 'N94', n: 'Dolor asociado a órganos genitales femeninos' },
  { c: 'L03', n: 'Celulitis' },
  { c: 'L50', n: 'Urticaria' },
  { c: 'L30', n: 'Dermatitis' },
  { c: 'Z00', n: 'Examen general / chequeo' },
  { c: 'Z34', n: 'Supervisión de embarazo normal' },
  { c: 'Z23', n: 'Necesidad de inmunización' },
  { c: 'I25', n: 'Enfermedad isquémica crónica del corazón' },
  { c: 'I26', n: 'Embolia pulmonar' },
  { c: 'I44', n: 'Bloqueo auriculoventricular' },
  { c: 'I49', n: 'Otras arritmias cardíacas' },
  { c: 'I95', n: 'Hipotensión' },
  { c: 'R00', n: 'Anormalidades del latido cardíaco (palpitaciones)' },
  { c: 'R57', n: 'Shock' },
  { c: 'J40', n: 'Bronquitis no especificada' },
  { c: 'J90', n: 'Derrame pleural' },
  { c: 'J93', n: 'Neumotórax' },
  { c: 'J96', n: 'Insuficiencia respiratoria' },
  { c: 'J12', n: 'Neumonía viral' },
  { c: 'J11', n: 'Influenza (gripe)' },
  { c: 'K59', n: 'Estreñimiento' },
  { c: 'K30', n: 'Dispepsia funcional' },
  { c: 'K25', n: 'Úlcera gástrica' },
  { c: 'K70', n: 'Enfermedad hepática alcohólica' },
  { c: 'K74', n: 'Fibrosis y cirrosis hepática' },
  { c: 'K57', n: 'Enfermedad diverticular' },
  { c: 'K37', n: 'Apendicitis no especificada' },
  { c: 'N19', n: 'Insuficiencia renal no especificada' },
  { c: 'N23', n: 'Cólico renal no especificado' },
  { c: 'N45', n: 'Orquitis y epididimitis' },
  { c: 'N76', n: 'Vaginitis / vulvovaginitis' },
  { c: 'N70', n: 'Salpingitis y ooforitis' },
  { c: 'N83', n: 'Quiste de ovario' },
  { c: 'E16', n: 'Hipoglucemia' },
  { c: 'E11.9', n: 'Diabetes tipo 2 sin complicaciones' },
  { c: 'E11.6', n: 'Diabetes tipo 2 con otras complicaciones' },
  { c: 'E04', n: 'Bocio no tóxico' },
  { c: 'E55', n: 'Deficiencia de vitamina D' },
  { c: 'E63', n: 'Deficiencia nutricional' },
  { c: 'G20', n: 'Enfermedad de Parkinson' },
  { c: 'G35', n: 'Esclerosis múltiple' },
  { c: 'G47', n: 'Trastornos del sueño' },
  { c: 'G62', n: 'Polineuropatía' },
  { c: 'M51', n: 'Hernia de disco intervertebral' },
  { c: 'M75', n: 'Lesiones del hombro' },
  { c: 'M77', n: 'Entesopatías (epicondilitis)' },
  { c: 'M81', n: 'Osteoporosis' },
  { c: 'F20', n: 'Esquizofrenia' },
  { c: 'F31', n: 'Trastorno afectivo bipolar' },
  { c: 'F43', n: 'Reacción a estrés grave y trastornos de adaptación' },
  { c: 'F90', n: 'Trastorno hipercinético (TDAH)' },
  { c: 'S93', n: 'Esguince de tobillo' },
  { c: 'S42', n: 'Fractura de hombro y brazo' },
  { c: 'S62', n: 'Fractura de muñeca y mano' },
  { c: 'S83', n: 'Esguince de rodilla' },
  { c: 'W57', n: 'Mordedura/picadura de insecto' },
  { c: 'T63', n: 'Efecto tóxico por contacto con animal venenoso' },
  { c: 'T30', n: 'Quemadura, región no especificada' },
  { c: 'A08', n: 'Infección intestinal viral' },
  { c: 'A15', n: 'Tuberculosis respiratoria' },
  { c: 'A46', n: 'Erisipela' },
  { c: 'B01', n: 'Varicela' },
  { c: 'B02', n: 'Herpes zóster' },
  { c: 'B26', n: 'Parotiditis (paperas)' },
  { c: 'B37', n: 'Candidiasis' },
  { c: 'B86', n: 'Escabiosis (sarna)' },
  { c: 'P07', n: 'Recién nacido prematuro / bajo peso' },
  { c: 'P59', n: 'Ictericia neonatal' },
  { c: 'R62', n: 'Retraso del desarrollo' },
  { c: 'J21', n: 'Bronquiolitis aguda' },
  { c: 'A87', n: 'Meningitis viral' },
  { c: 'G00', n: 'Meningitis bacteriana' },
  { c: 'H10', n: 'Conjuntivitis' },
  { c: 'H66', n: 'Otitis media' },
  { c: 'H60', n: 'Otitis externa' },
  { c: 'H81', n: 'Vértigo / trastornos vestibulares' },
  { c: 'H25', n: 'Catarata senil' },
  { c: 'H40', n: 'Glaucoma' },
  { c: 'D25', n: 'Leiomioma del útero (mioma)' },
  { c: 'C50', n: 'Tumor maligno de mama' },
  { c: 'C34', n: 'Tumor maligno de bronquio y pulmón' },
  { c: 'C61', n: 'Tumor maligno de próstata' },
  { c: 'C18', n: 'Tumor maligno de colon' },
  { c: 'D48', n: 'Tumor de comportamiento incierto' },
]

function normalizar(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
}

/** Igual al filtro de `openCie10()`: por código o diagnóstico, máximo 80. Además ignora tildes ("neumonia" encuentra "Neumonía"). */
export function buscarCie10(q: string): Cie10[] {
  const s = normalizar(q)
  return CIE10.filter((d) => !s || normalizar(d.n).includes(s) || d.c.toLowerCase().includes(s)).slice(0, 80)
}

/** Igual a `pickCie10()`: agrega "CÓDIGO - Nombre" en una línea nueva al final del texto actual. */
export function agregarCie10(actual: string | null | undefined, d: Cie10): string {
  const cur = (actual || '').trim()
  return (cur ? cur + '\n' : '') + d.c + ' - ' + d.n
}

/*
 * SNOMED CT. El catálogo no viene incluido (tiene licencia): el profesional
 * escribe el identificador del concepto y el término. Se guarda como la línea
 * "SCT <id> - término", que la base codifica sola (privado.dx_parsear) igual
 * que las líneas CIE-10.
 */
const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6], [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1], [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2], [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1], [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]

/** Identificador de concepto SNOMED CT: 6 a 18 dígitos con dígito verificador Verhoeff (mismo cálculo que `privado.sct_valido`). */
export function sctValido(id: string): boolean {
  const s = id.trim()
  if (!/^[1-9][0-9]{5,17}$/.test(s)) return false
  let c = 0
  for (let i = 0; i < s.length; i++) c = VERHOEFF_D[c][VERHOEFF_P[i % 8][Number(s[s.length - 1 - i])]]
  return c === 0
}

/** Agrega "SCT <id> - término" en una línea nueva al final del texto actual. */
export function agregarSnomed(actual: string | null | undefined, id: string, termino: string): string {
  const cur = (actual || '').trim()
  const t = termino.trim()
  return (cur ? cur + '\n' : '') + 'SCT ' + id.trim() + (t ? ' - ' + t : '')
}
