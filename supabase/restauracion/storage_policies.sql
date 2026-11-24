-- Políticas RLS de storage.objects (2026-10-09). `supabase db dump` NO incluye el esquema storage:
-- sin este paso, en una base restaurada nadie puede subir fotos, publicaciones ni logos.
-- Generado desde pg_policies del proyecto real. Mantener al día: cada migración que agregue una política de storage la agrega acá.
-- Uso: psql "<db_url>" -v ON_ERROR_STOP=1 -f storage_policies.sql
begin;
drop policy if exists "docs_delete_own_org" on storage.objects;
create policy "docs_delete_own_org" on storage.objects as permissive for delete to "authenticated"
  using (((bucket_id = 'documentos'::text) AND ((storage.foldername(name))[1] = (current_org_id())::text) AND privado.es_clinico()));
drop policy if exists "docs_insert_own_org" on storage.objects;
create policy "docs_insert_own_org" on storage.objects as permissive for insert to "authenticated"
  with check (((bucket_id = 'documentos'::text) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "docs_select_own_org" on storage.objects;
create policy "docs_select_own_org" on storage.objects as permissive for select to "authenticated"
  using (((bucket_id = 'documentos'::text) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "fotos medicos alta de la clinica" on storage.objects;
create policy "fotos medicos alta de la clinica" on storage.objects as permissive for insert to "authenticated"
  with check (((bucket_id = 'fotos-medicos'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "fotos medicos baja de la clinica" on storage.objects;
create policy "fotos medicos baja de la clinica" on storage.objects as permissive for delete to "authenticated"
  using (((bucket_id = 'fotos-medicos'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "fotos medicos cambio de la clinica" on storage.objects;
create policy "fotos medicos cambio de la clinica" on storage.objects as permissive for update to "authenticated"
  using (((bucket_id = 'fotos-medicos'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "fotos medicos lectura publica" on storage.objects;
create policy "fotos medicos lectura publica" on storage.objects as permissive for select to public
  using ((bucket_id = 'fotos-medicos'::text));
drop policy if exists "marcas alta de la clinica" on storage.objects;
create policy "marcas alta de la clinica" on storage.objects as permissive for insert to "authenticated"
  with check (((bucket_id = 'marcas'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text) AND ( SELECT privado.tiene_permiso('clinica_datos'::text) AS tiene_permiso)));
drop policy if exists "marcas baja de la clinica" on storage.objects;
create policy "marcas baja de la clinica" on storage.objects as permissive for delete to "authenticated"
  using (((bucket_id = 'marcas'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text) AND ( SELECT privado.tiene_permiso('clinica_datos'::text) AS tiene_permiso)));
drop policy if exists "marcas cambio de la clinica" on storage.objects;
create policy "marcas cambio de la clinica" on storage.objects as permissive for update to "authenticated"
  using (((bucket_id = 'marcas'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text) AND ( SELECT privado.tiene_permiso('clinica_datos'::text) AS tiene_permiso)));
drop policy if exists "marcas lectura publica" on storage.objects;
create policy "marcas lectura publica" on storage.objects as permissive for select to public
  using ((bucket_id = 'marcas'::text));
drop policy if exists "publicaciones alta de la clinica" on storage.objects;
create policy "publicaciones alta de la clinica" on storage.objects as permissive for insert to "authenticated"
  with check (((bucket_id = 'publicaciones'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "publicaciones baja de la clinica" on storage.objects;
create policy "publicaciones baja de la clinica" on storage.objects as permissive for delete to "authenticated"
  using (((bucket_id = 'publicaciones'::text) AND (current_org_id() IS NOT NULL) AND ((storage.foldername(name))[1] = (current_org_id())::text)));
drop policy if exists "publicaciones lectura publica" on storage.objects;
create policy "publicaciones lectura publica" on storage.objects as permissive for select to public
  using ((bucket_id = 'publicaciones'::text));
commit;
