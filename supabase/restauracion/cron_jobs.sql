-- Tareas programadas (pg_cron). `supabase db dump` NO las incluye: sin este paso, una base
-- restaurada queda sin despachar WhatsApp, sin recordatorios, sin cerrar controles y sin limpiar la API.
-- Uso (psql): psql "<db_url>" -v url=https://<proyecto>.supabase.co -v anon=<clave pública> -f cron_jobs.sql
-- Mantener al día: cada migración que agregue o cambie un cron.schedule lo agrega acá.
begin;
select cron.unschedule(jobname) from cron.job
 where jobname in ('cerrar-controles-vencidos', 'despachar-whatsapp', 'encolar-recordatorios', 'api-limpieza');

select cron.schedule('cerrar-controles-vencidos', '17 * * * *', $c$select public.controles_cerrar_vencidos();$c$);
select cron.schedule('encolar-recordatorios', '5 * * * *', $c$select public.recordatorios_encolar();$c$);
select cron.schedule('despachar-whatsapp', '*/2 * * * *', format(
  $c$select net.http_post(url := %L, headers := %L::jsonb, body := '{}'::jsonb);$c$,
  :'url' || '/functions/v1/enviar-notificaciones',
  json_build_object('Authorization', 'Bearer ' || :'anon', 'Content-Type', 'application/json')::text));
select cron.schedule('api-limpieza', '17 4 * * *', $c$
  delete from public.api_llamadas where created_at < now() - interval '90 days';
  delete from public.api_idempotencia where created_at < now() - interval '24 hours';
$c$);

select jobname, schedule from cron.job order by jobname;
commit;
