-- Mantém os eventos de demonstração sempre "frescos" (hoje, amanhã, fim de semana...).
create extension if not exists pg_cron;
select cron.schedule('arteria-refresh-demo', '*/15 * * * *', 'select public.refresh_demo()');
