-- Storage setup for public storefront assets.
-- Run this in the Supabase SQL editor for the project.

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values
  (
    'vehicle-photos',
    'vehicle-photos',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
  ),
  (
    'brand-assets',
    'brand-assets',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']::text[]
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read vehicle photos" on storage.objects;
drop policy if exists "Public read brand assets" on storage.objects;
drop policy if exists "Dealers insert own vehicle photos" on storage.objects;
drop policy if exists "Dealers update own vehicle photos" on storage.objects;
drop policy if exists "Dealers delete own vehicle photos" on storage.objects;
drop policy if exists "Dealers insert own brand assets" on storage.objects;
drop policy if exists "Dealers update own brand assets" on storage.objects;
drop policy if exists "Dealers delete own brand assets" on storage.objects;

create policy "Public read vehicle photos"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'vehicle-photos');

create policy "Public read brand assets"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'brand-assets');

create policy "Dealers insert own vehicle photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'vehicle-photos'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
);

create policy "Dealers update own vehicle photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'vehicle-photos'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
)
with check (
  bucket_id = 'vehicle-photos'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
);

create policy "Dealers delete own vehicle photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'vehicle-photos'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
);

create policy "Dealers insert own brand assets"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'brand-assets'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
);

create policy "Dealers update own brand assets"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'brand-assets'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
)
with check (
  bucket_id = 'brand-assets'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
);

create policy "Dealers delete own brand assets"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'brand-assets'
  and exists (
    select 1
    from public.dealerships
    where dealerships.id::text = (storage.foldername(name))[1]
      and dealerships.owner_id = auth.uid()
  )
);
