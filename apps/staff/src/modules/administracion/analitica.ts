import { ageFromBirthdate } from '@redmedica/date-utils'
import type { BarRow, RangoFechas } from './types'

/**
 * Pestañas "Suspensiones", "Pacientes" y "Crecimiento" del panel de
 * dirección — igual a los bloques `admp-suspensiones`/`admp-pacientes`/
 * `admp-crecer` de `loadAdmin()` (index.html:9101-9250), que el original
 * calculaba en la misma pasada que "Inicio". Funciones puras: reciben las
 * filas crudas y devuelven lo que se dibuja.
 */
export interface CitaAnalitica {
  starts_at: string
  status: string
  patient_id: string | null
  professional_id: string | null
  professionals: { name: string } | null
}

export interface PacienteAnalitica {
  id: string
  sex: string | null
  birthdate: string | null
  name: string
}

export interface DatosAnalitica {
  suspensiones: { noshow: number; canceladas: number; atendidas: number; total: number; pctNoShow: number; pctCancel: number; pctAtencion: number; noshowPorProfesional: BarRow[]; pacientesConMasNoshow: BarRow[] }
  pacientes: { registrados: number; atendidos: number; nuevos: number; recurrentes: number; porSexo: BarRow[]; porEdad: BarRow[]; masFrecuentes: BarRow[] }
  crecer: { promedioMensual: number; mesesConDatos: number; registrados: number; porMes: BarRow[]; porDiaSemana: BarRow[] }
}

const DOWN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

function topN(m: Record<string, number>, nombre: (id: string) => string, n: number): BarRow[] {
  return Object.entries(m)
    .map(([id, v]) => ({ label: nombre(id), value: v }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, n)
}

export function calcularAnalitica(
  citasPeriodo: CitaAnalitica[],
  todasLasCitas: Array<{ patient_id: string | null; starts_at: string }>,
  pacientes: PacienteAnalitica[],
  rango: RangoFechas,
  registrados: number
): DatosAnalitica {
  const fromISO = new Date(rango.desde + 'T00:00:00').toISOString()
  const toISO = new Date(rango.hasta + 'T23:59:59.999').toISOString()
  const total = citasPeriodo.length
  const div = total || 1
  const cuenta = (st: string) => citasPeriodo.filter((a) => a.status === st).length
  const atendidas = cuenta('atendida')
  const noshow = cuenta('no_asistio')
  const canceladas = cuenta('cancelada')

  const nombrePac: Record<string, string> = {}
  for (const p of pacientes) nombrePac[p.id] = p.name

  const noshowProf: Record<string, number> = {}
  const nombreProf: Record<string, string> = {}
  const porPac: Record<string, number> = {}
  const noshowPac: Record<string, number> = {}
  const porDow: Record<number, number> = {}
  for (const a of citasPeriodo) {
    porDow[new Date(a.starts_at).getDay()] = (porDow[new Date(a.starts_at).getDay()] || 0) + 1
    if (a.professional_id) {
      nombreProf[a.professional_id] = a.professionals?.name || '—'
      if (a.status === 'no_asistio') noshowProf[a.professional_id] = (noshowProf[a.professional_id] || 0) + 1
    }
    if (a.patient_id) {
      porPac[a.patient_id] = (porPac[a.patient_id] || 0) + 1
      if (a.status === 'no_asistio') noshowPac[a.patient_id] = (noshowPac[a.patient_id] || 0) + 1
    }
  }

  const primera: Record<string, string> = {}
  const porMes: Record<string, number> = {}
  for (const a of todasLasCitas) {
    if (a.patient_id && (!primera[a.patient_id] || a.starts_at < primera[a.patient_id])) primera[a.patient_id] = a.starts_at
    const mm = (a.starts_at || '').slice(0, 7)
    if (mm) porMes[mm] = (porMes[mm] || 0) + 1
  }
  const vistos = Object.keys(porPac)
  const nuevos = vistos.filter((pid) => primera[pid] && primera[pid] >= fromISO && primera[pid] <= toISO).length

  const sexo = { M: 0, F: 0, otro: 0 }
  const edades: Record<string, number> = { '0-17': 0, '18-30': 0, '31-45': 0, '46-60': 0, '61+': 0 }
  for (const p of pacientes) {
    const s = (p.sex || '').toUpperCase()
    if (s === 'M') sexo.M++
    else if (s === 'F') sexo.F++
    else sexo.otro++
    const age = p.birthdate ? ageFromBirthdate(p.birthdate) : null
    if (age != null) edades[age <= 17 ? '0-17' : age <= 30 ? '18-30' : age <= 45 ? '31-45' : age <= 60 ? '46-60' : '61+']++
  }

  const meses = Object.keys(porMes).sort().slice(-8)
  const filasMes = meses.map((m) => ({ label: m.slice(5) + '/' + m.slice(2, 4), value: porMes[m] }))

  return {
    suspensiones: {
      noshow,
      canceladas,
      atendidas,
      total,
      pctNoShow: Math.round((100 * noshow) / div),
      pctCancel: Math.round((100 * canceladas) / div),
      pctAtencion: Math.round((100 * atendidas) / div),
      noshowPorProfesional: topN(noshowProf, (id) => nombreProf[id] || '—', 12),
      pacientesConMasNoshow: topN(noshowPac, (id) => nombrePac[id] || '—', 10),
    },
    pacientes: {
      registrados,
      atendidos: vistos.length,
      nuevos,
      recurrentes: vistos.length - nuevos,
      porSexo: [
        { label: 'Femenino', value: sexo.F, color: '#b8437a' },
        { label: 'Masculino', value: sexo.M, color: '#0f4d3d' },
        ...(sexo.otro ? [{ label: 'Otro / NE', value: sexo.otro, color: '#8d948e' }] : []),
      ].filter((r) => r.value > 0),
      porEdad: Object.entries(edades)
        .map(([k, v]) => ({ label: k + ' años', value: v }))
        .filter((r) => r.value > 0),
      masFrecuentes: topN(porPac, (id) => nombrePac[id] || '—', 12),
    },
    crecer: {
      promedioMensual: filasMes.length ? Math.round(filasMes.reduce((s, r) => s + r.value, 0) / filasMes.length) : 0,
      mesesConDatos: meses.length,
      registrados,
      porMes: filasMes,
      porDiaSemana: [1, 2, 3, 4, 5, 6, 0].map((d) => ({ label: DOWN[d], value: porDow[d] || 0 })).filter((r) => r.value > 0),
    },
  }
}

/** Igual al cálculo de `loadKpis()` de index.html:10404-10433: el embudo se arma solo con los estados de las citas del periodo. */
export function calcularEmbudo(citas: Array<{ status: string; patient_id: string | null }>) {
  const total = citas.length
  const by = (s: string) => citas.filter((a) => a.status === s).length
  const atendidas = by('atendida')
  const noshow = by('no_asistio')
  const canceladas = by('cancelada')
  const agendadas = by('agendada')
  const confirmadas = by('confirmada')
  const enSala = by('en_sala')
  const pct = (n: number) => (total ? Math.round((100 * n) / total) : 0)
  return {
    total,
    atendidas,
    noshow,
    canceladas,
    unicos: new Set(citas.map((a) => a.patient_id).filter(Boolean)).size,
    pct,
    embudo: [
      { label: 'Agendadas', n: agendadas + confirmadas + enSala + atendidas + noshow, color: 'var(--primary)' },
      { label: 'Confirmadas', n: confirmadas + enSala + atendidas, color: 'var(--accent)' },
      { label: 'Atendidas', n: atendidas, color: 'var(--c-green)' },
      { label: 'No asistió', n: noshow, color: 'var(--danger)' },
      { label: 'Sin confirmar', n: agendadas, color: 'var(--c-amber)' },
    ],
    pctConfirmacion: pct(confirmadas + enSala + atendidas),
  }
}
