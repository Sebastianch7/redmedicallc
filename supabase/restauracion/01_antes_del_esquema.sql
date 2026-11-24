-- Paso obligatorio ANTES de cargar schema.sql en una base nueva de Supabase.
-- Una base nueva da por defecto todos los permisos a anon/authenticated/service_role sobre cada
-- tabla, secuencia y función que crea `postgres` en public. pg_dump vuelca los permisos de cada
-- objeto suponiendo los de fábrica de Postgres, así que sin este paso la copia queda con permisos
-- DE MÁS (funciones cerradas que se vuelven ejecutables, columnas protegidas que se vuelven escribibles).
-- schema.sql vuelve a poner al final los permisos por defecto que tenía el proyecto de origen.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;
