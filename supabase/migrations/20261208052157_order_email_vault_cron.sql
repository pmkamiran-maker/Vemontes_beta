-- Secure, Vault-backed configuration. No mail-provider credential is stored in Git.
alter function public.claim_order_email_jobs(integer) security invoker;

create function private.get_vemontes_order_mail_config(p_secret text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  expected_secret text;
  api_key text;
  sender text;
  admin_email text;
begin
  if p_secret is null or length(p_secret)<>64 then return null; end if;
  select decrypted_secret into expected_secret from vault.decrypted_secrets where name='vemontes_order_worker_secret' limit 1;
  if expected_secret is null or pg_catalog.sha256(pg_catalog.convert_to(p_secret,'UTF8')) <> pg_catalog.sha256(pg_catalog.convert_to(expected_secret,'UTF8')) then return null; end if;
  select decrypted_secret into api_key from vault.decrypted_secrets where name='vemontes_order_resend_key' limit 1;
  select decrypted_secret into sender from vault.decrypted_secrets where name='vemontes_order_from' limit 1;
  select decrypted_secret into admin_email from vault.decrypted_secrets where name='vemontes_order_admin_email' limit 1;
  if not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where lower(u.email)=lower(admin_email) and u.email_confirmed_at is not null and p.role='admin') then admin_email:=null; end if;
  return jsonb_build_object('api_key',api_key,'sender',sender,'admin_email',admin_email);
end $$;
revoke all on function private.get_vemontes_order_mail_config(text) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function private.get_vemontes_order_mail_config(text) to service_role;

create function public.get_vemontes_order_mail_config(p_secret text)
returns jsonb language sql security invoker set search_path='' as $$
 select private.get_vemontes_order_mail_config(p_secret);
$$;
revoke all on function public.get_vemontes_order_mail_config(text) from public,anon,authenticated;
grant execute on function public.get_vemontes_order_mail_config(text) to service_role;

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Cron remains a no-op until all five secrets are configured and there is work.
create function private.kick_vemontes_order_mail()
returns void language plpgsql security invoker set search_path='' as $$
declare
  project_url text;
  worker_secret text;
begin
  if not exists(select 1 from public.order_email_outbox where (status='pending' and next_attempt_at<=now()) or (status='processing' and lease_until<=now())) then return; end if;
  if (select count(distinct name) from vault.decrypted_secrets where name in ('vemontes_order_worker_secret','vemontes_order_project_url','vemontes_order_admin_email','vemontes_order_resend_key','vemontes_order_from') and length(trim(decrypted_secret))>0)<>5 then return; end if;
  select decrypted_secret into project_url from vault.decrypted_secrets where name='vemontes_order_project_url' limit 1;
  select decrypted_secret into worker_secret from vault.decrypted_secrets where name='vemontes_order_worker_secret' limit 1;
  if project_url !~ '^https://[a-z0-9]+[.]supabase[.]co/?$' or length(worker_secret)<>64 then return; end if;
  perform net.http_post(
    url:=rtrim(project_url,'/')||'/functions/v1/order-email-worker',
    headers:=jsonb_build_object('Content-Type','application/json','x-order-worker-secret',worker_secret),
    body:='{}'::jsonb, timeout_milliseconds:=60000
  );
end $$;
revoke all on function private.kick_vemontes_order_mail() from public,anon,authenticated,service_role;
select cron.schedule('vemontes-order-email-worker','* * * * *','select private.kick_vemontes_order_mail();');
