-- GiftSoul: make the image Storage buckets PUBLIC so uploaded photos display.
-- Symptom this fixes: profile photos and product images upload fine but show as
-- broken images — because the bucket is private, so its public URL is rejected.
--
-- Run this in Supabase → SQL Editor. (Creates the buckets if they don't exist
-- and flips them to public. Safe to run more than once.)

insert into storage.buckets (id, name, public)
values
  ('creator-photos', 'creator-photos', true),
  ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

-- Optional: allow anyone to READ objects in these buckets (public buckets are
-- already readable via their public URL; this is a belt-and-suspenders policy).
drop policy if exists "Public read GiftSoul images" on storage.objects;
create policy "Public read GiftSoul images"
  on storage.objects for select
  using (bucket_id in ('creator-photos', 'product-images'));
