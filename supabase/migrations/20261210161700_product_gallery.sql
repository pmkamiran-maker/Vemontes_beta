-- VEMONTES product galleries. Run once; statements remain safe if repeated.
alter table public.catalog_products
  add column if not exists image_gallery jsonb not null default '[]'::jsonb;

do $ddl$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.catalog_products'::regclass and conname='catalog_product_gallery_array') then
    alter table public.catalog_products
      add constraint catalog_product_gallery_array
      check (jsonb_typeof(image_gallery)='array' and jsonb_array_length(image_gallery)<=12);
  end if;
end;
$ddl$;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('vemontes-gallery','vemontes-gallery',true,5242880,array['image/jpeg','image/png','image/webp']::text[])
on conflict(id) do nothing;

do $policies$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Vemontes admin photo uploads') then
    create policy "Vemontes admin photo uploads" on storage.objects for insert to authenticated
    with check(bucket_id='vemontes-gallery' and exists(
      select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'
    ));
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Vemontes admin photo listing') then
    create policy "Vemontes admin photo listing" on storage.objects for select to authenticated
    using(bucket_id='vemontes-gallery' and exists(
      select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'
    ));
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Vemontes admin photo cleanup') then
    create policy "Vemontes admin photo cleanup" on storage.objects for delete to authenticated
    using(bucket_id='vemontes-gallery' and exists(
      select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin'
    ));
  end if;
end;
$policies$;
