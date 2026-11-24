import { ref } from 'vue'
import type { RenglonOrden, RenglonReceta } from './itemsDocumento'

/**
 * Equivalente al objeto global `E` de portal.html:643 — un solo estado
 * compartido por toda la app (mismo motivo que `usePortada`/`useBusqueda`
 * en `apps/directorio`: hay una sola pantalla activa a la vez, no instancias
 * independientes por componente).
 */
export type Seccion =
  | 'inicio'
  | 'ficha'
  | 'resultados'
  | 'recetas'
  | 'chat'
  | 'novedades'
  | 'red'
  | 'clinicas'
  | 'historia'
  | 'permisos'
  | 'accesos'
  | 'teleconsultas'
  | 'solicitudes'
  | 'membresia'

export interface Paciente {
  nombre: string
  documento?: string | null
  nacimiento?: string | null
  grupo_sanguineo?: string | null
  alergias?: string | null
}

export interface Antecedente {
  tipo: string
  titulo?: string
  observaciones?: string
}

export interface Visita {
  medico?: string
  especialidad?: string
  fecha: string
  motivo?: string
  diagnostico?: string
  indicaciones?: string
}

export interface ResultadoExamen {
  nombre: string
  estado: 'resultado' | string
  fecha: string
  informe?: string
  archivo?: string
  /** Valores con su rango (`examen_valores`, desde 2026-10-09). Solo laboratorio. */
  valores?: ValorExamen[] | null
}

export interface ValorExamen {
  analito: string
  valor: string
  unidad?: string | null
  ref_min?: number | null
  ref_max?: number | null
  estado: 'bajo' | 'normal' | 'alto' | 'sin_rango' | 'no_numerico'
}

export interface ClinicaInfo {
  nombre: string
  direccion?: string
  telefono?: string
}

/** Renglón de receta: acepta los dos formatos que hay en la base (ver `core/itemsDocumento.ts`). */
export type ItemReceta = RenglonReceta

export interface Receta {
  medico?: string
  fecha: string
  items?: ItemReceta[]
  notas?: string
  licencia?: string
}

/** Renglón de orden de examen: acepta los dos formatos que hay en la base (ver `core/itemsDocumento.ts`). */
export type ItemOrden = RenglonOrden

export interface OrdenExamen {
  medico?: string
  fecha: string
  items?: ItemOrden[]
  notas?: string
  licencia?: string
}

export interface PortalBundle {
  paciente: Paciente
  clinica: ClinicaInfo
  /** También viene en `portal_inicio` — el backend lo duplica en las dos respuestas. */
  historial_completo?: boolean
  antecedentes: Antecedente[]
  visitas: Visita[]
  laboratorio: ResultadoExamen[]
  imagenes: ResultadoExamen[]
  recetas: Receta[]
  ordenes: OrdenExamen[]
  [k: string]: unknown
}

export interface Certificado {
  tipo: 'reposo' | 'asistencia' | 'salud' | 'libre' | string
  folio: string
  fecha: string
  texto?: string
  dias?: number
  medico?: string
}

export interface ProximaCita {
  cita_id?: string
  medico?: string
  motivo?: string
  inicio: string
  telemedicina?: boolean
  requiere_pago?: boolean
  pago?: 'esperando' | 'confirmado' | string
  clinica_id?: string
  precio?: string | number
  /** appointments.status — llega desde DIS.8_3 (SPRINT_DISENO T8.dis.3); antes, undefined. */
  estado?: 'agendada' | 'confirmada' | 'en_sala' | string
  especialidad?: string | null
}

export interface PortalInicio {
  proxima_cita?: ProximaCita | null
  resultados_nuevos?: number
  recetas_activas?: number
  mensajes_sin_leer?: number
  historial_completo?: boolean
  solicitudes_pendientes?: number
  plan_vigente?: boolean
}

export interface Examen {
  nombre?: string
}

export interface Control {
  id: string
  estado: 'disponible' | 'abierto' | 'cerrado' | string
  examenes?: Examen[]
  medico?: string
  medico_id?: string
  pedido_el?: string
  clinica?: string
  modalidad?: string
}

export interface Aviso {
  leido?: boolean
  texto: string
  clinica?: string
  cuando: string
}

export interface CitaParaOpinar {
  cita_id: string
  medico?: string
  especialidad?: string
  clinica?: string
  cuando?: string
}

export interface PromoMedico {
  id: string
  nombre: string
  foto?: string | null
  especialidad?: string
  puntaje?: number
  opiniones?: number
  precio?: string | number
  moneda?: string
  bio?: string
}

export interface ClinicaVinculo {
  ficha_id: string
  clinica: string
  ciudad?: string
  estado: 'activo' | 'pendiente' | 'revocado' | string
  historial_completo?: boolean
  solicitado?: string
}

export interface Cuenta {
  nombre?: string
  documento?: string
  email?: string
  telefono?: string | null
  [k: string]: unknown
}

const cuenta = ref<Cuenta | null>(null)
const clinicas = ref<ClinicaVinculo[]>([])
const ficha = ref<string | null>(null)
const datos = ref<PortalBundle | null>(null)
const inicio = ref<PortalInicio | null>(null)
const controles = ref<Control[]>([])
const avisos = ref<Aviso[]>([])
const paraOpinar = ref<CitaParaOpinar[]>([])
const promo = ref<PromoMedico[]>([])
const seccion = ref<Seccion>('inicio')

/** Único estado compartido — mismo criterio que `useNotify()` de ui-kit. */
export function useEstadoPortal() {
  return { cuenta, clinicas, ficha, datos, inicio, controles, avisos, paraOpinar, promo, seccion }
}

/** Igual a `ir(s)` de portal.html:927-934 (el resaltado del nav y el título se resuelven reactivamente en `App.vue`). */
export function ir(s: Seccion): void {
  seccion.value = s
  window.scrollTo(0, 0)
}
