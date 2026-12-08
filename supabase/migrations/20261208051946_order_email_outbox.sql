-- Transactional outbox: enqueue only for newly inserted orders, not existing orders.
create table public.order_email_outbox (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  audience text not null check (audience in ('customer','admin')),
  status text not null default 'pending' check (status in ('pending','processing','sent','failed')),
  attempts integer not null default 0 check (attempts >= 0),
  created_at timestamptz not null default now(),
  next_attempt_at timestamptz not null default now(),
  first_attempt_at timestamptz,
  lease_id uuid,
  lease_until timestamptz,
  sent_at timestamptz,
  provider_id text,
  last_error text,
  unique(order_id,audience)
);
create index order_email_outbox_ready_idx on public.order_email_outbox(status,next_attempt_at,lease_until);
alter table public.order_email_outbox enable row level security;
revoke all on public.order_email_outbox from public,anon,authenticated;
grant select,update on public.order_email_outbox to service_role;
grant select on public.orders to service_role;

create or replace function private.enqueue_order_email()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into public.order_email_outbox(order_id,audience)
  values (new.id,'customer'),(new.id,'admin')
  on conflict(order_id,audience) do nothing;
  return new;
end;
$$;
revoke all on function private.enqueue_order_email() from public,anon,authenticated;
create trigger enqueue_order_email_after_insert
after insert on public.orders for each row execute function private.enqueue_order_email();

-- Claim a bounded batch with an expiring lease. Only the worker can execute.
create or replace function public.claim_order_email_jobs(p_limit integer default 5)
returns setof public.order_email_outbox
language plpgsql security definer set search_path='' as $$
begin
  update public.order_email_outbox
    set status='failed', lease_id=null, lease_until=null, last_error='RETRY_WINDOW_EXHAUSTED'
    where status in ('pending','processing')
      and (status='pending' or lease_until<=now())
      and (attempts>=8 or first_attempt_at<=now()-interval '23 hours');
  return query
  with ready as (
    select q.id from public.order_email_outbox q
      where ((q.status='pending' and q.next_attempt_at<=now())
             or (q.status='processing' and q.lease_until<=now()))
        and q.attempts<8
        and (q.first_attempt_at is null or q.first_attempt_at>now()-interval '23 hours')
      order by q.created_at,q.id
      limit greatest(1,least(coalesce(p_limit,5),10))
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

comment on table public.order_email_outbox is 'Sent means accepted by provider, not proof of inbox delivery. Never exposed to clients.';
