-- Storage buckets for team logos and player photos.
-- Public read (so <Image> can load them); admin-only writes.

insert into storage.buckets (id, name, public)
values ('team-logos', 'team-logos', true),
       ('player-photos', 'player-photos', true)
on conflict (id) do nothing;

create policy "public read team assets"
  on storage.objects for select
  using (bucket_id in ('team-logos', 'player-photos'));

create policy "admin writes team assets"
  on storage.objects for insert
  with check (bucket_id in ('team-logos', 'player-photos') and public.is_admin());

create policy "admin updates team assets"
  on storage.objects for update
  using (bucket_id in ('team-logos', 'player-photos') and public.is_admin());

create policy "admin deletes team assets"
  on storage.objects for delete
  using (bucket_id in ('team-logos', 'player-photos') and public.is_admin());
