-- Disparadores sobre auth.users (2026-10-09). `supabase db dump` NO incluye el esquema auth: sin este paso,
-- en una base restaurada registrarse no crea el perfil ni la clínica (handle_new_user no corre).
-- Generado desde pg_trigger del proyecto real. Uso: psql "<db_url>" -v ON_ERROR_STOP=1 -f auth_triggers.sql
begin;
drop trigger if exists on_auth_user_created on auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
commit;
