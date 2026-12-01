insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('quagbot-pdf-previews', 'quagbot-pdf-previews', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

create policy "Read own QuagBot PDF previews"
on storage.objects for select to authenticated
using (
  bucket_id = 'quagbot-pdf-previews'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 1
);

create policy "Store own QuagBot PDF previews"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'quagbot-pdf-previews'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and array_length(storage.foldername(name), 1) = 1
  and storage.filename(name) ~* '^[[:xdigit:]]{8}(-[[:xdigit:]]{4}){3}-[[:xdigit:]]{12}\.pdf$'
);
