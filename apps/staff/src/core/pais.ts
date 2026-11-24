import { useEstadoStaff } from './estado'

/**
 * País de la clínica (`organizations.country_code` → tabla `countries`): de
 * acá salen el indicativo para WhatsApp y el nombre del documento de
 * identidad. Antes estaba todo fijo para Venezuela (+58, "Cédula", "V-12345678").
 */
export interface PaisInfo {
  code: string
  name: string
  phone_prefix: string
  doc_label: string
  doc_hint: string
}

/** Lo que había fijo antes: si la clínica no tiene país cargado, se comporta igual que siempre. */
export const PAIS_POR_DEFECTO: PaisInfo = { code: 'VE', name: 'Venezuela', phone_prefix: '+58', doc_label: 'Cédula de identidad', doc_hint: 'V-12345678' }

export function paisClinica(): PaisInfo {
  return useEstadoStaff().org.value?.countries || PAIS_POR_DEFECTO
}

/** Solo los dígitos del indicativo ("+57" → "57"). */
export function prefijoTelefono(pais: Pick<PaisInfo, 'phone_prefix'> = paisClinica()): string {
  return pais.phone_prefix.replace(/\D/g, '')
}

/** Tipos de documento de identidad de cada país (`patients.document_type` guarda el `codigo`). El primero es el habitual. */
export const TIPOS_DOCUMENTO: Record<string, Array<{ codigo: string; nombre: string }>> = {
  VE: [
    { codigo: 'V', nombre: 'Cédula venezolana (V)' },
    { codigo: 'E', nombre: 'Cédula de extranjero (E)' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  CO: [
    { codigo: 'CC', nombre: 'Cédula de ciudadanía (CC)' },
    { codigo: 'TI', nombre: 'Tarjeta de identidad (TI)' },
    { codigo: 'RC', nombre: 'Registro civil (RC)' },
    { codigo: 'CE', nombre: 'Cédula de extranjería (CE)' },
    { codigo: 'PPT', nombre: 'Permiso por protección temporal (PPT)' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  CL: [
    { codigo: 'RUN', nombre: 'RUN / RUT' },
    { codigo: 'PA', nombre: 'Pasaporte' },
    { codigo: 'DE', nombre: 'Documento extranjero' },
  ],
  PE: [
    { codigo: 'DNI', nombre: 'DNI' },
    { codigo: 'CE', nombre: 'Carné de extranjería (CE)' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  EC: [
    { codigo: 'CI', nombre: 'Cédula' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  AR: [
    { codigo: 'DNI', nombre: 'DNI' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  MX: [
    { codigo: 'CURP', nombre: 'CURP' },
    { codigo: 'INE', nombre: 'Credencial INE' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  PA: [
    { codigo: 'CIP', nombre: 'Cédula' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  DO: [
    { codigo: 'CIE', nombre: 'Cédula' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
  ES: [
    { codigo: 'DNI', nombre: 'DNI' },
    { codigo: 'NIE', nombre: 'NIE' },
    { codigo: 'PA', nombre: 'Pasaporte' },
  ],
}

/** Tipos de documento del país de la clínica (o los del país por defecto). Incluye `actual` si es de otro país, para no perderlo al editar. */
export function tiposDocumento(code: string = paisClinica().code, actual?: string | null): Array<{ codigo: string; nombre: string }> {
  const lista = TIPOS_DOCUMENTO[code] || TIPOS_DOCUMENTO[PAIS_POR_DEFECTO.code]
  return actual && !lista.some((t) => t.codigo === actual) ? [...lista, { codigo: actual, nombre: actual }] : lista
}

/** "CC 1022399551" — el número con la sigla de su tipo, o solo el número si no tiene tipo. */
export function documentoConTipo(documento: string | null | undefined, tipo: string | null | undefined): string {
  if (!documento) return ''
  return tipo ? tipo + ' ' + documento : documento
}

/**
 * Indicativos para elegir en un teléfono: hay pacientes cuyo número principal
 * es del extranjero. Ordenados por nombre; los de `countries` están todos.
 * Un indicativo por fila (el `<select>` elige por valor): EE. UU. y Canadá comparten el +1.
 */
export const INDICATIVOS: Array<{ pais: string; prefijo: string }> = [
  { pais: 'Alemania', prefijo: '49' },
  { pais: 'Argentina', prefijo: '54' },
  { pais: 'Bolivia', prefijo: '591' },
  { pais: 'Brasil', prefijo: '55' },
  { pais: 'Chile', prefijo: '56' },
  { pais: 'Colombia', prefijo: '57' },
  { pais: 'Costa Rica', prefijo: '506' },
  { pais: 'Cuba', prefijo: '53' },
  { pais: 'Ecuador', prefijo: '593' },
  { pais: 'El Salvador', prefijo: '503' },
  { pais: 'España', prefijo: '34' },
  { pais: 'Estados Unidos / Canadá', prefijo: '1' },
  { pais: 'Francia', prefijo: '33' },
  { pais: 'Guatemala', prefijo: '502' },
  { pais: 'Honduras', prefijo: '504' },
  { pais: 'Italia', prefijo: '39' },
  { pais: 'México', prefijo: '52' },
  { pais: 'Nicaragua', prefijo: '505' },
  { pais: 'Panamá', prefijo: '507' },
  { pais: 'Paraguay', prefijo: '595' },
  { pais: 'Perú', prefijo: '51' },
  { pais: 'Portugal', prefijo: '351' },
  { pais: 'Reino Unido', prefijo: '44' },
  { pais: 'República Dominicana', prefijo: '1809' },
  { pais: 'Uruguay', prefijo: '598' },
  { pais: 'Venezuela', prefijo: '58' },
]

/**
 * Separa un teléfono guardado en indicativo + número. Los guardados con "+"
 * ("+57 3168642973") traen su indicativo; los viejos, en formato local
 * ("0412-1234567"), se toman como del país de la clínica.
 */
export function separarTelefono(valor: string | null | undefined, prefijoPorDefecto: string): { prefijo: string; numero: string } {
  const v = (valor || '').trim()
  if (!v.startsWith('+')) return { prefijo: prefijoPorDefecto, numero: v }
  const digitos = v.replace(/\D/g, '')
  const prefijo = [...new Set(INDICATIVOS.map((i) => i.prefijo))].sort((a, b) => b.length - a.length).find((p) => digitos.startsWith(p))
  if (!prefijo) return { prefijo: prefijoPorDefecto, numero: v }
  // conserva el formato que escribió la persona después del indicativo
  const resto = v.slice(1).replace(/^\s*/, '')
  let quitados = 0
  let i = 0
  while (i < resto.length && quitados < prefijo.length) {
    if (/\d/.test(resto[i])) quitados++
    i++
  }
  return { prefijo, numero: resto.slice(i).trim() }
}

/** Indicativo + número → "+57 3168642973". Sin número, vacío. El 0 inicial del formato local se quita. */
export function unirTelefono(prefijo: string, numero: string): string {
  const n = numero.trim().replace(/^0+/, '')
  return n ? '+' + prefijo + ' ' + n : ''
}

/** Tipo de documento con el que arranca un formulario de paciente nuevo: el habitual del país. */
export function tipoDocumentoPorDefecto(): string {
  return tiposDocumento()[0]?.codigo || ''
}
