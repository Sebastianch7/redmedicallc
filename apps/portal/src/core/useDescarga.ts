import { ref } from 'vue'
import { fecha } from '@redmedica/date-utils'
import { useEstadoPortal } from './estado'
import { useHistoriaUnificada, H_NOMBRE, type HistoriaUnificada } from './historia'
import { descargarTexto } from './descargarTexto'

/** Igual a `H_TIPOS` de portal.html:1438-1444. */
export const H_TIPOS: Array<[string, string]> = [
  ['antecedentes', 'Antecedentes y alergias'],
  ['consulta', 'Consultas presenciales'],
  ['telemedicina', 'Consultas por videollamada'],
  ['resultado', 'Exámenes de laboratorio'],
  ['imagen', 'Imágenes'],
  ['receta', 'Recetas'],
  ['urgencia', 'Urgencias'],
  ['hospitalizacion', 'Hospitalizaciones'],
  ['certificado', 'Certificados'],
]

const abierta = ref(false)
const preset = ref<string | undefined>(undefined)

/**
 * Selector "elegí qué descargar" — igual a `abrirDescarga()`/
 * `bajarSeleccion()`/`cerrarDescarga()` de portal.html:1434-1555. Se puede
 * abrir desde cualquier módulo (Inicio, Resultados, Mi cuenta, Historia);
 * si la historia todavía no se cargó, se pide acá — antes había que pasar
 * por "Mi historia" primero, que era el paso de más que sobraba.
 */
export function useDescarga() {
  const { obtenerOCargar } = useHistoriaUnificada()

  async function abrir(p?: string): Promise<void> {
    let h: HistoriaUnificada | null
    try {
      h = await obtenerOCargar()
    } catch {
      window.alert('No pudimos cargar tu historia. Probá de nuevo en un momento.')
      return
    }
    if (!h || !(h.eventos || []).length) {
      window.alert('Todavía no hay nada para descargar.')
      return
    }
    preset.value = p
    abierta.value = true
  }

  function cerrar(): void {
    abierta.value = false
  }

  /** Igual a `bajarSeleccion()` de portal.html:1501-1554. */
  function bajarSeleccion(tipos: string[], clinicas: string[], especialidades: string[]): void {
    if (!tipos.length) {
      window.alert('Elegí al menos una cosa para incluir.')
      return
    }
    const { historia } = useHistoriaUnificada()
    const h = historia.value
    if (!h) return
    const todasEsp = !especialidades.length || especialidades.includes('__todas')
    const eventos = (h.eventos || []).filter(
      (e) =>
        tipos.includes(e.tipo) &&
        (!clinicas.length || clinicas.includes(e.clinica)) &&
        (todasEsp || (e.especialidad && especialidades.includes(e.especialidad)))
    )
    const conAntecedentes = tipos.includes('antecedentes')
    if (!eventos.length && !conAntecedentes) {
      window.alert('Con esos filtros no queda nada. Probá marcando algo más.')
      return
    }

    const { cuenta, datos } = useEstadoPortal()
    const d = datos.value

    const txt = [
      'HISTORIA CLÍNICA — SELECCIÓN DEL PACIENTE',
      cuenta.value ? `${cuenta.value.nombre || ''} — Documento ${cuenta.value.documento || ''}` : '',
      `Descargada el ${fecha(new Date(), true)}`,
      '',
      `INCLUYE: ${tipos.map((t) => (H_TIPOS.find((x) => x[0] === t) || [undefined, t])[1]).join(', ')}`,
      clinicas.length ? `CLÍNICAS: ${clinicas.join(' · ')}` : '',
      todasEsp ? '' : `ESPECIALIDADES: ${especialidades.filter((s) => s !== '__todas').join(' · ')}`,
      '',
      conAntecedentes && d && d.paciente
        ? `--- ANTECEDENTES ---\n` +
          `Alergias: ${d.paciente.alergias || 'ninguna registrada'}\n` +
          `Grupo sanguíneo: ${d.paciente.grupo_sanguineo || 'no registrado'}\n` +
          ((d.antecedentes || []).length
            ? (d.antecedentes || []).map((a) => `[${a.tipo}] ${a.titulo || ''}${a.observaciones ? ': ' + a.observaciones : ''}`).join('\n') +
              '\n'
            : 'Sin antecedentes cargados.\n')
        : '',
      eventos.length ? `${eventos.length} REGISTRO${eventos.length === 1 ? '' : 'S'}:` : '',
      ...eventos.map(
        (e) =>
          `${fecha(e.cuando)}  [${(H_NOMBRE[e.tipo] || e.tipo).toUpperCase()}]  ${e.titulo || ''}\n` +
          `           ${e.clinica}${e.ciudad ? ' · ' + e.ciudad : ''} — ${e.quien || ''}` +
          (e.especialidad ? ` (${e.especialidad})` : '') +
          (e.detalle ? `\n           ${e.detalle}` : '')
      ),
      '',
      'Selección hecha por el paciente desde el portal de RedMédica.',
      'No es la historia completa: incluye solo lo que el paciente eligió mostrar.',
      'Cada clínica conserva el original de la parte que le corresponde.',
    ]
      .filter((l) => l !== '')
      .join('\n')

    descargarTexto(`historia-${cuenta.value?.documento || 'paciente'}-${new Date().toISOString().slice(0, 10)}.txt`, txt)
    cerrar()
  }

  return { abierta, preset, abrir, cerrar, bajarSeleccion }
}
