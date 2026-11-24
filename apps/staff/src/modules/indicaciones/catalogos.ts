/**
 * Catálogos del widget "Indicar medicamentos, laboratorio e imágenes" — igual a
 * `MED_GROUPS`, `EXAM_CATALOG` y `EXAM_TABS` de index.html:5343, :7222, :7229.
 * Copiados tal cual (mismo contenido y orden).
 */
export interface MedCatalogo {
  n: string;
  d: string;
}
export interface GrupoMed {
  r: string;
  label: string;
  meds: MedCatalogo[];
}
export interface TabExamen {
  id: string;
  label: string;
  cat: string;
  catKey: string;
}

export const MED_GROUPS: GrupoMed[] = [
  {
    r: "EV",
    label: "Endovenoso (EV)",
    meds: [
      { n: "Ketoprofeno", d: "100 mg" },
      { n: "Metamizol (Dipirona)", d: "1 g" },
      { n: "Omeprazol", d: "40 mg" },
      { n: "Ondansetrón", d: "4 mg" },
      { n: "Ceftriaxona", d: "1 g" },
      { n: "Ranitidina", d: "50 mg" },
      { n: "Hidrocortisona", d: "100 mg" },
      { n: "Metoclopramida", d: "10 mg" },
      { n: "Solución fisiológica 0.9%", d: "500 ml" },
      { n: "Ringer lactato", d: "500 ml" },
      { n: "Tramadol", d: "100 mg" },
      { n: "Furosemida", d: "20 mg" },
      { n: "Dexametasona", d: "8 mg" },
      { n: "Paracetamol", d: "1 g" },
      { n: "Ampicilina/Sulbactam", d: "1.5 g" },
      { n: "Metronidazol", d: "500 mg" },
    ],
  },
  {
    r: "IM",
    label: "Intramuscular (IM)",
    meds: [
      { n: "Diclofenaco", d: "75 mg" },
      { n: "Ketoprofeno", d: "100 mg" },
      { n: "Betametasona", d: "4 mg" },
      { n: "Dexametasona", d: "8 mg" },
      { n: "Penicilina benzatínica", d: "1.200.000 UI" },
      { n: "Metoclopramida", d: "10 mg" },
      { n: "Vitamina B12", d: "1 amp" },
    ],
  },
  {
    r: "VO",
    label: "Vía oral (VO)",
    meds: [
      { n: "Paracetamol", d: "500 mg" },
      { n: "Ibuprofeno", d: "400 mg" },
      { n: "Amoxicilina", d: "500 mg" },
      { n: "Amoxicilina/Clavulánico", d: "875 mg" },
      { n: "Azitromicina", d: "500 mg" },
      { n: "Loratadina", d: "10 mg" },
      { n: "Omeprazol", d: "20 mg" },
      { n: "Losartán", d: "50 mg" },
      { n: "Metformina", d: "850 mg" },
      { n: "Prednisona", d: "20 mg" },
      { n: "Salbutamol", d: "2 puff" },
    ],
  },
  {
    r: "SC",
    label: "Subcutáneo (SC)",
    meds: [
      { n: "Enoxaparina", d: "40 mg" },
      { n: "Insulina cristalina", d: "s/ esquema" },
      { n: "Heparina", d: "5000 UI" },
    ],
  },
  {
    r: "NEB",
    label: "Nebulización",
    meds: [
      { n: "Salbutamol", d: "0.5 ml + SF" },
      { n: "Bromuro de ipratropio", d: "0.5 mg" },
      { n: "Budesonida", d: "0.5 mg" },
    ],
  },
];

export const EXAM_CATALOG: Record<string, string[]> = {
  Laboratorio: [
    "Hemograma completo",
    "PCR (Proteína C reactiva)",
    "VHS",
    "Glicemia",
    "Hemoglobina glicosilada (HbA1c)",
    "Urea",
    "Creatinina",
    "Electrolitos plasmáticos (Na/K/Cl)",
    "Perfil hepático",
    "Perfil lipídico",
    "Perfil bioquímico",
    "Troponinas",
    "Dímero D",
    "TP / INR",
    "TTPA",
    "Orina completa",
    "Urocultivo",
    "Grupo sanguíneo y Rh",
    "Gases arteriales",
    "TSH",
    "T4 libre",
    "Amilasa",
    "Lipasa",
    "Bilirrubina total y directa",
    "Calcio",
    "Magnesio",
    "Fósforo",
    "Ácido láctico",
    "Hemocultivos (2 sets)",
    "Ferritina",
    "Test de embarazo (β-hCG)",
    "Procalcitonina",
  ],
  Imagenología: [
    "RX de tórax",
    "RX de abdomen simple",
    "RX de columna",
    "RX de extremidad",
    "TAC de cerebro",
    "TAC de tórax",
    "TAC de abdomen y pelvis",
    "Resonancia de encéfalo",
    "Resonancia de columna",
    "Ecografía abdominal",
    "Ecografía pélvica",
    "Ecografía renal y vías urinarias",
    "Ecocardiograma",
    "Ecodoppler de miembros inferiores",
    "Angio-TAC",
    "Mamografía",
  ],
  "Otros / procedimientos": [
    "ECG (electrocardiograma)",
    "Endoscopía digestiva alta",
    "Colonoscopía",
    "Espirometría",
    "Test de esfuerzo",
    "Holter de ritmo",
    "Punción lumbar",
  ],
  Interconsultas: [
    "Interconsulta a Medicina Interna",
    "Interconsulta a Cardiología",
    "Interconsulta a Cirugía General",
    "Interconsulta a Traumatología",
    "Interconsulta a Neurología",
    "Interconsulta a Ginecología",
    "Interconsulta a Urología",
    "Interconsulta a Pediatría",
    "Interconsulta a Psiquiatría",
    "Interconsulta a Anestesiología",
    "Interconsulta a Nefrología",
    "Interconsulta a Gastroenterología",
    "Interconsulta a Otorrinolaringología",
    "Interconsulta a Oftalmología",
  ],
  Cirugías: [
    "Apendicectomía",
    "Colecistectomía",
    "Herniorrafia",
    "Laparotomía exploradora",
    "Drenaje de absceso",
    "Curación avanzada",
    "Sutura de herida",
    "Reducción de fractura",
    "Cesárea",
    "Legrado uterino",
  ],
};

export const EXAM_TABS: TabExamen[] = [
  {
    id: "lab",
    label: "Laboratorio",
    cat: "Laboratorio",
    catKey: "laboratorio",
  },
  { id: "img", label: "Imágenes", cat: "Imagenología", catKey: "imagenologia" },
  { id: "otr", label: "Otros", cat: "Otros / procedimientos", catKey: "otros" },
  {
    id: "ic",
    label: "Interconsultas",
    cat: "Interconsultas",
    catKey: "interconsulta",
  },
  { id: "cx", label: "Cirugías", cat: "Cirugías", catKey: "cirugia" },
];

/** Categoría de examen (`catKey`) según el nombre del catálogo — igual a `CAT2KEY` de index.html:7323. */
export const CAT2KEY: Record<string, string> = Object.fromEntries(
  EXAM_TABS.map((t) => [t.cat, t.catKey]),
);
