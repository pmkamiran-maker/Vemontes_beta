-- Review submissions are authentic user content, not manufactured ratings.
-- RLS: any visitor can read approved reviews, authors can read their own pending
-- submissions, and administrators can approve or reject them.
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_slug text not null references public.catalog_products(slug) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 2 and 70),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 20 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  constraint one_review_per_user_product unique (product_slug,user_id)
);
create index if not exists product_reviews_public_idx on public.product_reviews(product_slug,created_at desc) where status='approved';
create index if not exists product_reviews_moderation_idx on public.product_reviews(created_at desc) where status='pending';
alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from public,anon,authenticated;
grant select on public.product_reviews to anon, authenticated;
grant insert (product_slug,user_id,author_name,rating,body) on public.product_reviews to authenticated;
grant update (status) on public.product_reviews to authenticated;
grant all on public.product_reviews to service_role;

create policy "Everyone reads approved reviews" on public.product_reviews for select
  to anon,authenticated using (status='approved');
create policy "Review authors read their own submissions" on public.product_reviews for select
  to authenticated using ((select auth.uid())=user_id);
create policy "Admins read all submitted reviews" on public.product_reviews for select
  to authenticated using (exists (
    select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'
  ));
create policy "Real accounts submit pending reviews" on public.product_reviews for insert
  to authenticated with check (
    (select auth.uid())=user_id and status='pending'
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  );
create policy "Admins moderate reviews" on public.product_reviews for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'))
  with check (exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'));
