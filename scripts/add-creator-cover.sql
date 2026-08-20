-- GiftSoul: add a cover/banner photo column to creators.
-- Run in Supabase → SQL Editor. Safe to run more than once.

alter table creators
  add column if not exists cover_url text;

-- Note: cover images upload to the existing "creator-photos" Storage bucket
-- (folder "covers"), so no new bucket is needed.
