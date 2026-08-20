-- GiftSoul: clean up duplicate / junk data from repeated seeding & testing.
-- Run in Supabase → SQL Editor. Safe to run more than once.
--
-- Approach: duplicates are HIDDEN (is_published / is_active = false), not deleted,
-- so nothing that references them (orders, enquiries, pools) can break. Only the
-- junk test creator and duplicate stories — which nothing references — are deleted.
-- Everything here is reversible (just flip the flags back / re-seed).

-- 1. Remove the junk test creator ("Satyam Satyam / dhsjd", gibberish bio).
--    It has no products attached, so this delete is safe.
delete from creators
where id = '64f5668c-8153-4e5e-8ce1-f4adb0fda075';

-- 2. De-duplicate the AI stories (Wall of Moments). No foreign keys point here,
--    so a straight delete is safe. Keeps the earliest copy of each story text.
delete from gift_requests g
using (
  select id,
         row_number() over (partition by lower(trim(story_text)) order by created_at) AS rn
  from gift_requests
) d
where g.id = d.id and d.rn > 1;

-- 3. Hide duplicate CREATORS from the public listing (keep the earliest of each
--    name + shop). Their products stay visible; only the /creators list is cleaned.
update creators
set is_active = false
where id in (
  select id from (
    select id,
           row_number() over (
             partition by lower(trim(name)), lower(trim(coalesce(shop_name,'')))
             order by created_at
           ) AS rn
    from creators
  ) d
  where d.rn > 1
);

-- 4. Hide duplicate PRODUCTS from the marketplace (keep the earliest of each name).
--    Orders referencing older copies remain intact.
update products
set is_published = false
where id in (
  select id from (
    select id,
           row_number() over (partition by lower(trim(name)) order by created_at) AS rn
    from products
  ) d
  where d.rn > 1
);

-- ---------------------------------------------------------------------------
-- OPTIONAL — if you later want to PERMANENTLY delete the hidden duplicates
-- (rather than just hide them), do it carefully after confirming no orders
-- reference them. Ask and I'll write that FK-aware version.
-- To undo everything above: set is_active / is_published back to true.
-- ---------------------------------------------------------------------------
