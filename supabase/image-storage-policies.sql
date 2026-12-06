-- Provision private buckets using documented Supabase SQL method.
-- No changes to collection tables. Run as administrator.
begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('pokespheria-originals','pokespheria-originals',false,50000000,array['image/png','image/jpeg','image/webp','image/gif','image/avif']), ('pokespheria-optimized','pokespheria-optimized',false,10000000,array['image/webp','image/png','image/jpeg']) on conflict (id) do nothing;
do $$
begin
  if (select count(*) from storage.buckets where id in ('pokespheria-originals','pokespheria-optimized') and public = false) <> 2 then
    raise exception 'Both private buckets must exist before applying policies';
  end if;
end $$;
-- Restrictive guard prevents other permissive policies from widening access.
drop policy if exists ps_archive_read_guard on storage.objects;
create policy ps_archive_read_guard on storage.objects as restrictive for select to public
using (bucket_id not in ('pokespheria-originals','pokespheria-optimized') or
       (auth.uid() is not null and (storage.foldername(name))[1] = auth.uid()::text));
drop policy if exists ps_archive_owner_read on storage.objects;
create policy ps_archive_owner_read on storage.objects for select to authenticated
using (bucket_id in ('pokespheria-originals','pokespheria-optimized')
       and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists ps_archive_insert_guard on storage.objects;
create policy ps_archive_insert_guard on storage.objects as restrictive for insert to public
with check (bucket_id not in ('pokespheria-originals','pokespheria-optimized'));
drop policy if exists ps_archive_update_guard on storage.objects;
create policy ps_archive_update_guard on storage.objects as restrictive for update to public
using (bucket_id not in ('pokespheria-originals','pokespheria-optimized'))
with check (bucket_id not in ('pokespheria-originals','pokespheria-optimized'));
drop policy if exists ps_archive_delete_guard on storage.objects;
create policy ps_archive_delete_guard on storage.objects as restrictive for delete to public
using (bucket_id not in ('pokespheria-originals','pokespheria-optimized'));
commit;
