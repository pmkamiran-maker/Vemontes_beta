-- Switch order notifications to Gmail SMTP using implicit TLS on port 465.
-- The old Resend credentials are not used. SMTP stays disabled until the owner enables it.
alter table public.order_email_outbox add column smtp_dispatch_started_at timestamptz;

create index order_email_outbox_smtp_dispatch_idx
  on public.order_email_outbox(smtp_dispatch_started_at)
  where smtp_dispatch_started_at is not null;

create or replace function private.get_vemontes_order_mail_config(p_secret text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  expected_secret text;
  smtp_user text;
  smtp_password text;
  admin_email text;
  smtp_enabled boolean;
begin
  if p_secret is null or length(p_secret)<>64 then return null; end if;
  select decrypted_secret into expected_secret from vault.decrypted_secrets where name='vemontes_order_worker_secret' limit 1;
  if expected_secret is null or pg_catalog.sha256(pg_catalog.convert_to(p_secret,'UTF8')) <> pg_catalog.sha256(pg_catalog.convert_to(expected_secret,'UTF8')) then return null; end if;
  select decrypted_secret into smtp_user from vault.decrypted_secrets where name='vemontes_order_smtp_user' limit 1;
  select decrypted_secret into smtp_password from vault.decrypted_secrets where name='vemontes_order_smtp_password' limit 1;
  select decrypted_secret into admin_email from vault.decrypted_secrets where name='vemontes_order_admin_email' limit 1;
  select exists(select 1 from vault.decrypted_secrets where name='vemontes_order_smtp_enabled' and lower(trim(decrypted_secret))='true') into smtp_enabled;
  if not exists(select 1 from auth.users u join public.profiles p on p.id=u.id where lower(u.email)=lower(admin_email) and u.email_confirmed_at is not null and p.role='admin') then admin_email:=null; end if;
  return jsonb_build_object('smtp_user',smtp_user,'smtp_password',smtp_password,'admin_email',admin_email,'smtp_enabled',smtp_enabled);
end $$;
revoke all on function private.get_vemontes_order_mail_config(text) from public,anon,authenticated;
grant execute on function private.get_vemontes_order_mail_config(text) to service_role;

-- SMTP does not offer provider idempotency keys. An expired lease with a dispatch
-- marker is terminal/uncertain, not a normal retry. An operator must review it.
create or replace function public.claim_order_email_jobs(p_limit integer default 5)
returns setof public.order_email_outbox
language plpgsql security invoker set search_path='' as $$
begin
  update public.order_email_outbox
    set status='failed',lease_id=null,lease_until=null,last_error='SMTP_OUTCOME_UNKNOWN'
    where status='processing' and lease_until<=now() and smtp_dispatch_started_at is not null;
  update public.order_email_outbox
    set status='failed', lease_id=null, lease_until=null, last_error='RETRY_WINDOW_EXHAUSTED'
    where status in ('pending','processing')
      and (status='pending' or lease_until<=now())
      and smtp_dispatch_started_at is null
      and (attempts>=8 or first_attempt_at<=now()-interval '23 hours');
  -- Conservative rolling limit: at most 100 accepted or uncertain messages per 24h.
  if (select count(*) from public.order_email_outbox where smtp_dispatch_started_at>now()-interval '24 hours')>=100 then return; end if;
  return query
  with ready as (
    select q.id from public.order_email_outbox q
      where ((q.status='pending' and q.next_attempt_at<=now())
             or (q.status='processing' and q.lease_until<=now()))
        and q.smtp_dispatch_started_at is null
        and q.attempts<8
        and (q.first_attempt_at is null or q.first_attempt_at>now()-interval '23 hours')
      order by q.created_at,q.id
      limit greatest(1,least(coalesce(p_limit,2),2))
      for update skip locked
  )
  update public.order_email_outbox q set
    status='processing', attempts=q.attempts+1,
    first_attempt_at=coalesce(q.first_attempt_at,now()),
    lease_id=gen_random_uuid(), lease_until=now()+interval '5 minutes'
  from ready where q.id=ready.id returning q.*;
end;
$$;
revoke all on function public.claim_order_email_jobs(integer) from public,anon,authenticated;
grant execute on function public.claim_order_email_jobs(integer) to service_role;

-- The reservation is atomic, bounded, and tied to the current lease.
create function public.reserve_order_email_smtp_dispatch(p_job_id uuid,p_lease_id uuid)
returns text language plpgsql security invoker set search_path='' as $$
declare updated integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(176842113,465);
  if (select count(*) from public.order_email_outbox where smtp_dispatch_started_at>now()-interval '24 hours')>=100 then return 'daily_limit'; end if;
  update public.order_email_outbox set smtp_dispatch_started_at=now()
    where id=p_job_id and lease_id=p_lease_id and status='processing'
      and lease_until>now() and smtp_dispatch_started_at is null;
  get diagnostics updated=row_count;
  return case when updated=1 then 'reserved' else 'stale_lease' end;
end $$;
revoke all on function public.reserve_order_email_smtp_dispatch(uuid,uuid) from public,anon,authenticated;
grant execute on function public.reserve_order_email_smtp_dispatch(uuid,uuid) to service_role;

-- No HTTP requests or SMTP attempts when disabled or missing credentials.
create or replace function private.kick_vemontes_order_mail()
returns void language plpgsql security invoker set search_path='' as $$
declare
  project_url text;
  worker_secret text;
begin
  if not exists(select 1 from public.order_email_outbox where (status='pending' and next_attempt_at<=now()) or (status='processing' and lease_until<=now())) then return; end if;
  if not exists(select 1 from vault.decrypted_secrets where name='vemontes_order_smtp_enabled' and lower(trim(decrypted_secret))='true') then return; end if;
  if (select count(distinct name) from vault.decrypted_secrets where name in ('vemontes_order_worker_secret','vemontes_order_project_url','vemontes_order_admin_email','vemontes_order_smtp_user','vemontes_order_smtp_password') and length(trim(decrypted_secret))>0)<>5 then return; end if;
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
-- Explicit owner activation, separate from credential creation.
do $$
begin
  if not exists(select 1 from vault.secrets where name='vemontes_order_smtp_enabled') then
    perform vault.create_secret('false','vemontes_order_smtp_enabled','Owner activation switch for transactional SMTP');
  end if;
end $$;
comment on column public.order_email_outbox.smtp_dispatch_started_at is 'SMTP dispatch marker; never blindly retry uncertain acceptance.';
