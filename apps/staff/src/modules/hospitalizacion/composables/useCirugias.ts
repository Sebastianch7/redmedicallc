import { reactive, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { ymd } from '../../agenda/fechaCalendario'
import type { EstadoCirugia, Surgery } from '../types'

/** Igual a `loadSurgeries()`/`openSurgeryModal()`/`saveSurgery()`/`setSurgeryStatus()`/`deleteSurgery()` de index.html:8533-8598. */
const cirugias = ref<Surgery[]>([])
const cargando = ref(false)

interface FormCirugia {
  procedure: string
  professionalId: string
  anesthesia: string
  fecha: string
  hora: string
  status: EstadoCirugia
  findings: string
  notes: string
}

function ahora(): { fecha: string; hora: string } {
  const d = new Date()
  return { fecha: ymd(d), hora: d.toTimeString().slice(0, 5) }
}

function formVacio(): FormCirugia {
  const { fecha, hora } = ahora()
  return { procedure: '', professionalId: '', anesthesia: '', fecha, hora, status: 'programada', findings: '', notes: '' }
}

const form = reactive<FormCirugia>(formVacio())
const editandoId = ref<string | null>(null)
const modalAbierto = ref(false)

export function useCirugias() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    cirugias.value = await api.cargarCirugias(enc)
    cargando.value = false
  }

  function abrirNueva(): void {
    Object.assign(form, formVacio())
    editandoId.value = null
    modalAbierto.value = true
  }

  /** Igual a `openSurgeryModal()` con `surgId` (index.html:8553-8579), precarga los valores de la cirugía. */
  async function abrirEditar(id: string): Promise<void> {
    const s = await api.cargarCirugia(id)
    if (!s) return
    form.procedure = s.procedure || ''
    form.professionalId = s.professional_id || ''
    form.anesthesia = s.anesthesia || ''
    form.fecha = s.scheduled_at ? ymd(new Date(s.scheduled_at)) : ahora().fecha
    form.hora = s.scheduled_at ? new Date(s.scheduled_at).toTimeString().slice(0, 5) : ahora().hora
    form.status = s.status
    form.findings = s.findings || ''
    form.notes = s.notes || ''
    editandoId.value = id
    modalAbierto.value = true
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  /** Igual a `saveSurgery()` de index.html:8581-8592. */
  async function guardar(enc: Encuentro, nombreProfesional: string | null): Promise<{ ok: boolean; error?: string }> {
    const procedure = form.procedure.trim()
    if (!procedure) return { ok: false, error: 'Poné el procedimiento' }
    try {
      await api.guardarCirugia(enc, editandoId.value, {
        procedure,
        professionalId: form.professionalId || null,
        surgeon: form.professionalId ? nombreProfesional : null,
        anesthesia: form.anesthesia,
        fecha: form.fecha,
        hora: form.hora,
        status: form.status,
        findings: form.findings,
        notes: form.notes,
      })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo guardar' }
    }
    modalAbierto.value = false
    await cargar(enc)
    return { ok: true }
  }

  /** Igual a `setSurgeryStatus()` — el botón "Realizada ✓" de la lista. */
  async function marcarRealizada(enc: Encuentro, id: string): Promise<void> {
    try {
      await api.cambiarEstadoCirugia(id, 'realizada')
    } catch {
      return
    }
    await cargar(enc)
  }

  /** Igual a `deleteSurgery()` — el `confirm()` lo pide el componente. */
  async function eliminar(enc: Encuentro, id: string): Promise<void> {
    try {
      await api.eliminarCirugia(id)
    } catch {
      return
    }
    await cargar(enc)
  }

  return { cirugias, cargando, form, editandoId, modalAbierto, cargar, abrirNueva, abrirEditar, cerrar, guardar, marcarRealizada, eliminar }
}
