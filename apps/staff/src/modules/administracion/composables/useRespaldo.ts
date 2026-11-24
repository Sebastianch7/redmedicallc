import { ref } from 'vue'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import { ymd } from '../../agenda/fechaCalendario'

/** Igual a la lista `tables` de `exportarBackup()` (index.html:1939). */
const TABLAS = ['patients', 'professionals', 'appointments', 'consultations', 'prescriptions', 'exam_orders', 'exam_results', 'er_visits', 'admissions', 'vital_signs', 'medication_orders', 'clinical_notes', 'cash_movements', 'audit_log'] as const

const generando = ref(false)

/**
 * Botón "Respaldo" del panel de dirección — igual a `exportarBackup()` de
 * index.html:1935-1996: baja en JSON todas las filas de la clínica, tabla por
 * tabla (de a 1000), más los usuarios y roles (`respaldo_usuarios`). Si una
 * tabla no se pudo leer, el archivo lo dice (`completo: false`) y se pregunta
 * antes de descargar un respaldo parcial. Cada descarga queda registrada
 * (`registrar_respaldo`).
 */
export function useRespaldo() {
  async function generar(): Promise<{ ok: boolean; mensaje: string; parcial?: boolean }> {
    const { orgId, orgName } = useEstadoStaff()
    const org = orgId.value
    if (!org) return { ok: false, mensaje: 'Sin clínica' }
    generando.value = true
    try {
      const backup: {
        generado: string
        clinica: string
        organization_id: string
        completo: boolean
        tablas_con_problema: Array<{ tabla: string; motivo: string; filas_rescatadas: number }>
        tablas: Record<string, unknown[]>
        usuarios?: unknown
      } = { generado: new Date().toISOString(), clinica: orgName.value, organization_id: org, completo: true, tablas_con_problema: [], tablas: {} }

      for (const t of TABLAS) {
        let todas: unknown[] = []
        let desde = 0
        const pagina = 1000
        let fallo: string | null = null
        for (;;) {
          const { data, error } = await sb.from(t).select('*').eq('organization_id', org).range(desde, desde + pagina - 1)
          // Un error no puede dejar la tabla vacía en silencio: el archivo diría "completo" con una tabla faltante.
          if (error) {
            fallo = error.message || String(error)
            break
          }
          todas = todas.concat(data || [])
          if (!data || data.length < pagina) break
          desde += pagina
          if (desde > 200000) break
        }
        backup.tablas[t] = todas
        if (fallo) {
          backup.completo = false
          backup.tablas_con_problema.push({ tabla: t, motivo: fallo, filas_rescatadas: todas.length })
        }
      }

      // Usuarios y roles viven en el sistema de acceso, no en las tablas: sin esto, restaurar devuelve las historias pero no quién era quién.
      try {
        const { data: us } = await sb.rpc('respaldo_usuarios')
        if (us && (us as { ok?: boolean }).ok) backup.usuarios = us
      } catch {
        /* si el rol no puede leerla, el respaldo sigue igual */
      }

      if (!backup.completo) {
        const faltan = backup.tablas_con_problema.map((x) => x.tabla).join(', ')
        const seguir = confirm(
          'ESTE RESPALDO ESTÁ INCOMPLETO.\n\n' +
            'No se pudieron leer estas tablas: ' +
            faltan +
            '.\n\n' +
            'Suele pasar porque tu rol no tiene permiso para leerlas — la auditoría y la caja son de dirección. Si necesitás un respaldo completo, pedíselo a alguien con ese rol.\n\n' +
            '¿Descargar igual el respaldo parcial?'
        )
        if (!seguir) return { ok: false, mensaje: 'Respaldo cancelado.' }
      }

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `respaldo_${(orgName.value || 'clinica').replace(/[^\w]+/g, '_')}_${ymd(new Date())}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      const total = Object.values(backup.tablas).reduce((s, arr) => s + arr.length, 0)
      // Queda registrado cuándo se hizo: de eso depende poder responder "¿cuándo fue el último respaldo?".
      try {
        await sb.rpc('registrar_respaldo', { p_registros: total, p_completo: backup.completo })
      } catch {
        /* no frena la descarga */
      }
      return backup.completo
        ? { ok: true, mensaje: `Respaldo completo descargado (${total} registros)` }
        : { ok: true, parcial: true, mensaje: `⚠ Respaldo PARCIAL descargado (${total} registros, faltan ${backup.tablas_con_problema.length} tablas)` }
    } catch (e) {
      return { ok: false, mensaje: 'No se pudo generar el respaldo: ' + (e instanceof Error ? e.message : String(e)) }
    } finally {
      generando.value = false
    }
  }

  return { generando, generar }
}
