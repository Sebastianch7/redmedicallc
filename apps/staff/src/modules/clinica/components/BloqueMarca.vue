<script setup lang="ts">
/**
 * "Marca y enlace propio" — funcionalidad nueva (2026-10-09, ALCANCE_MVP.md
 * Prueba 2.8). La clínica elige su enlace (`/c/<slug>`), su color y su logo;
 * con ese enlace el portal del paciente y el acceso del equipo se ven con su
 * marca. Nombre, dirección y teléfono salen solos de los datos de arriba.
 * Se guarda aparte (`marcas_clinica`, supabase/_respaldo_marca).
 */
import { computed, ref, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { coloresMarca, enlaceClinica, slugDesdeNombre, slugValido, type MarcaClinica } from '@redmedica/domain-marca'
import { PORTAL_URL, STAFF_URL } from '@redmedica/supabase-client'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import { useMarca } from '../../../core/useMarca'

const props = defineProps<{ abierta: boolean }>()
const { orgId, orgName } = useEstadoStaff()
const { poner } = useMarca()
const { toast } = useNotify()

const existe = ref(false)
/** Mientras carga, los campos quedan deshabilitados: si no, lo que se escribe rápido se pisa con lo que llega de la base. */
const cargando = ref(true)
const slug = ref('')
const color = ref('#1f4e8c')
const logoUrl = ref<string | null>(null)
const guardando = ref(false)
const subiendo = ref(false)

const slugOk = computed(() => slugValido(slug.value))
const colorFinal = computed(() => coloresMarca(color.value)?.principal || color.value)
const colorAjustado = computed(() => colorFinal.value.toLowerCase() !== color.value.toLowerCase())
const absoluta = (u: string) => new URL(u, window.location.href).href
const enlacePortal = computed(() => (slugOk.value ? enlaceClinica(absoluta(PORTAL_URL), slug.value) : ''))
const enlaceStaff = computed(() => (slugOk.value ? enlaceClinica(absoluta(STAFF_URL), slug.value) : ''))

watch(
  () => props.abierta,
  async (v) => {
    if (!v || !orgId.value) return
    cargando.value = true
    const { data } = await sb.from('marcas_clinica').select('slug,color,logo_url').eq('organization_id', orgId.value).maybeSingle()
    cargando.value = false
    existe.value = !!data
    slug.value = data?.slug || slugDesdeNombre(orgName.value || '')
    color.value = data?.color || '#1f4e8c'
    logoUrl.value = data?.logo_url || null
  },
  { immediate: true },
)

async function subirLogo(e: Event): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !orgId.value) return
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return toast('El logo tiene que ser PNG, JPG o WebP.', 'err')
  if (file.size > 1024 * 1024) return toast('El logo pesa más de 1 MB.', 'err')
  subiendo.value = true
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const ruta = `${orgId.value}/logo-${Date.now()}.${ext}`
  const { error } = await sb.storage.from('marcas').upload(ruta, file, { contentType: file.type, upsert: true })
  subiendo.value = false
  if (error) return toast('No se pudo subir el logo: ' + error.message, 'err')
  logoUrl.value = sb.storage.from('marcas').getPublicUrl(ruta).data.publicUrl
  toast('Logo subido. Guardá la marca para usarlo.', 'info')
}

async function guardar(): Promise<void> {
  if (!orgId.value) return
  if (!slugOk.value) return toast('El enlace solo puede tener minúsculas, números y guiones (3 a 40).', 'err')
  guardando.value = true
  const datos = { slug: slug.value, color: colorFinal.value, logo_url: logoUrl.value, activo: true }
  const q = existe.value
    ? sb.from('marcas_clinica').update(datos).eq('organization_id', orgId.value)
    : // nombre/dirección/teléfono los completa la base desde la clínica (y la sesión no tiene permiso para escribirlos)
      sb.from('marcas_clinica').insert({ organization_id: orgId.value, ...datos } as never)
  const { error } = await q
  guardando.value = false
  if (error) {
    toast(/duplicate|unique/i.test(error.message) ? 'Ese enlace ya lo usa otra clínica. Probá con otro.' : 'No se pudo guardar la marca: ' + error.message, 'err')
    return
  }
  existe.value = true
  const { data } = await sb.from('marcas_clinica').select('organization_id,slug,nombre,logo_url,color,direccion,telefono').eq('organization_id', orgId.value).maybeSingle()
  poner((data as MarcaClinica | null) ?? null)
  toast('Marca guardada', 'ok')
}

function copiar(t: string): void {
  void navigator.clipboard?.writeText(t).then(() => toast('Enlace copiado', 'ok'))
}
</script>

<template>
  <div class="section-label u-mt-14">Marca y enlace propio</div>
  <div class="row-2">
    <div class="field">
      <label for="mc-slug">Enlace de la clínica</label>
      <input id="mc-slug" v-model="slug" :disabled="cargando" placeholder="centro-medico-x" @input="slug = slug.toLowerCase()" />
    </div>
    <div class="field">
      <label for="mc-color">Color</label>
      <div class="u-fila u-gap-8">
        <input id="mc-color" v-model="color" type="color" :disabled="cargando" class="mc-color" />
        <span class="mc-muestra" :style="{ background: colorFinal }">Botón</span>
      </div>
    </div>
  </div>
  <p v-if="slug && !slugOk" class="mc-error">Solo minúsculas, números y guiones; entre 3 y 40 caracteres.</p>
  <p v-if="colorAjustado" class="mc-aviso">Ese color se oscurece un poco para que el texto blanco encima se lea bien.</p>
  <div class="field">
    <label>Logo</label>
    <div class="u-fila u-gap-10 u-wrap">
      <img v-if="logoUrl" :src="logoUrl" alt="Logo de la clínica" class="mc-logo" />
      <label class="btn btn-ghost mc-subir">
        {{ subiendo ? 'Subiendo…' : logoUrl ? 'Cambiar logo' : 'Subir logo' }}
        <input type="file" accept="image/png,image/jpeg,image/webp" class="mc-archivo" :disabled="subiendo || cargando" @change="subirLogo" />
      </label>
      <button v-if="logoUrl" type="button" class="btn btn-ghost" @click="logoUrl = null">Quitar</button>
    </div>
  </div>
  <div v-if="slugOk" class="note note-info mc-enlaces">
    <b>Portal de tus pacientes:</b> <a :href="enlacePortal" target="_blank" rel="noopener">{{ enlacePortal }}</a>
    <button type="button" class="btn btn-ghost mc-copiar" @click="copiar(enlacePortal)">Copiar</button><br />
    <b>Acceso del equipo:</b> <a :href="enlaceStaff" target="_blank" rel="noopener">{{ enlaceStaff }}</a>
    <button type="button" class="btn btn-ghost mc-copiar" @click="copiar(enlaceStaff)">Copiar</button><br />
    Con esos enlaces se ven tu logo, tu color, tu nombre y tu dirección en lugar de los de RedMédica.
  </div>
  <div class="mc-acciones">
    <button type="button" class="btn btn-primary" :disabled="guardando || cargando || !slugOk" @click="guardar">Guardar marca</button>
  </div>
</template>

<style scoped>
/* (0,2,0) le gana a `.field input` (0,1,1), que fija ancho, alto y padding. */
.mc-color{width:52px;height:36px;padding:2px}
.mc-error{color:var(--danger);font-size:12.5px;margin:-4px 0 8px}
.mc-aviso{font-size:12.5px;color:var(--ink-soft);margin:-4px 0 8px}
.mc-subir{cursor:pointer}
.mc-archivo{display:none}
.mc-enlaces{word-break:break-all}
.mc-copiar{padding:1px 8px;margin-left:4px}
.mc-acciones{display:flex;justify-content:flex-end}
.mc-muestra {
  color: #fff;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 13px;
  font-weight: 600;
}
.mc-logo {
  height: 44px;
  max-width: 160px;
  object-fit: contain;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 4px;
  background: #fff;
}
</style>
