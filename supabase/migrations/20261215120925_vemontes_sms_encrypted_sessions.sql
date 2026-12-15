create schema vemontes_sms_private;
revoke all on schema vemontes_sms_private from public, anon, authenticated;
create table vemontes_sms_private.sessions (
  slot text primary key check (slot ~ '^[0-9a-f]{64}$'),
  box text not null check(length(box) between 40 and 32768),
  expires_at timestamptz not null,
  lease uuid, retry_at timestamptz, updated_at timestamptz not null default now()
);
alter table vemontes_sms_private.sessions enable row level security;
revoke all on vemontes_sms_private.sessions from public, anon, authenticated;

-- Only ciphertext passes through PostgREST. New pairing keys select independent slots.
create function public.vemontes_sms_session(p_slot text,p_box text,p_exp bigint,p_owner uuid,p_save boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  s vemontes_sms_private.sessions%rowtype;
begin
  if p_owner is null then raise exception 'missing lease'; end if;
  if p_save then
    update vemontes_sms_private.sessions
      set box=p_box, expires_at=to_timestamp(p_exp), lease=null, retry_at=null, updated_at=now()
      where slot=p_slot and lease=p_owner;
    if found then return '{"saved":true}'::jsonb; end if;
    return jsonb_build_object('saved',exists(select 1 from vemontes_sms_private.sessions where slot=p_slot and box=p_box));
  end if;
  insert into vemontes_sms_private.sessions(slot,box,expires_at)
    values(p_slot,p_box,to_timestamp(p_exp)) on conflict do nothing;
  select * into strict s from vemontes_sms_private.sessions where slot=p_slot for update;
  if s.expires_at > now()+interval '90 seconds' then
    return jsonb_build_object('box',s.box);
  end if;
  if s.retry_at > now() then return '{"busy":true}'::jsonb; end if;
  update vemontes_sms_private.sessions set lease=p_owner,retry_at=now()+interval '45 seconds' where slot=p_slot;
  return jsonb_build_object('box',s.box,'refresh',true);
end $$;
revoke all on function public.vemontes_sms_session(text,text,bigint,uuid,boolean) from public,anon,authenticated;
grant execute on function public.vemontes_sms_session(text,text,bigint,uuid,boolean) to service_role;
notify pgrst, 'reload schema';
