// Seed a set of corporate / professional gifts (for bosses, colleagues, clients,
// teams). Category labels match src/app/lib/constants.js so the marketplace
// filters work. Safe to re-run — it skips any product whose name already exists.
//
//   Run with:  node scripts/seed-professional-gifts.js
//
// Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local.

const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local')
  if (!fs.existsSync(envPath)) {
    console.error('Could not find .env.local at', envPath)
    process.exit(1)
  }
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const eq = t.indexOf('=')
    if (eq === -1) continue
    const k = t.slice(0, eq).trim()
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
    if (!process.env[k]) process.env[k] = v
  }
}
loadEnvLocal()

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

const CORP = 'Corporate & Professional Gifts'
const DESK = 'Desk & Office Accessories'

const PRODUCTS = [
  { name: 'Personalised leather desk organiser', description: 'Handcrafted leather desk organiser, engraved with a name or logo. A refined gift for a manager or colleague.', base_price: 1800, category: CORP, lead_time_days: 6, emotion_tags: ['appreciation', 'respect'], occasion_tags: ['promotion', 'work-anniversary'], recipient_tags: ['boss', 'colleague'], product_type: 'handmade' },
  { name: 'Engraved wooden pen set', description: 'A premium wooden pen duo in a gift box, personalised with initials — ideal for promotions and client gifting.', base_price: 950, category: CORP, lead_time_days: 4, emotion_tags: ['congratulations', 'appreciation'], occasion_tags: ['promotion', 'onboarding', 'client-gifting'], recipient_tags: ['colleague', 'client'], product_type: 'handmade' },
  { name: 'Premium corporate gift hamper', description: 'A curated hamper of gourmet treats, coffee, and a keepsake — assembled by hand for clients and teams.', base_price: 2500, category: CORP, lead_time_days: 5, emotion_tags: ['gratitude', 'appreciation'], occasion_tags: ['client-gifting', 'appreciation'], recipient_tags: ['client', 'team'], product_type: 'handmade' },
  { name: 'Personalised desk name-plate', description: 'A handmade wooden or acrylic desk name-plate — a thoughtful welcome or promotion gift.', base_price: 750, category: DESK, lead_time_days: 4, emotion_tags: ['pride', 'achievement'], occasion_tags: ['promotion', 'onboarding'], recipient_tags: ['colleague', 'boss'], product_type: 'handmade' },
  { name: 'Engraved insulated steel mug', description: 'A double-walled steel coffee mug, laser-engraved with a name or team message. Great for staff appreciation.', base_price: 650, category: DESK, lead_time_days: 3, emotion_tags: ['appreciation', 'gratitude'], occasion_tags: ['appreciation', 'work-anniversary'], recipient_tags: ['team', 'colleague'], product_type: 'handmade' },
  { name: 'Leather portfolio & document folder', description: 'A handstitched leather portfolio for documents and a notepad — a polished gift for a boss or client.', base_price: 1600, category: CORP, lead_time_days: 7, emotion_tags: ['respect', 'achievement'], occasion_tags: ['promotion', 'client-gifting'], recipient_tags: ['boss', 'client'], product_type: 'handmade' },
  { name: 'Desk succulent terrarium', description: 'A low-maintenance glass terrarium to green up any desk — a warm welcome or appreciation gift.', base_price: 550, category: DESK, lead_time_days: 4, emotion_tags: ['new beginnings', 'self-care'], occasion_tags: ['onboarding', 'appreciation'], recipient_tags: ['colleague', 'team'], product_type: 'handmade' },
  { name: 'Personalised diary & pen combo', description: 'A hardbound diary embossed with initials, paired with a matching pen — a classic year-start or welcome gift.', base_price: 720, category: DESK, lead_time_days: 3, emotion_tags: ['appreciation', 'gratitude'], occasion_tags: ['new-year', 'onboarding'], recipient_tags: ['colleague', 'team'], product_type: 'handmade' },
  { name: 'Retirement memory frame', description: 'A handcrafted keepsake frame to honour years of service — a heartfelt farewell or retirement gift.', base_price: 1400, category: CORP, lead_time_days: 6, emotion_tags: ['gratitude', 'nostalgia'], occasion_tags: ['retirement', 'farewell'], recipient_tags: ['colleague', 'boss'], product_type: 'handmade' },
  { name: 'Artisan tea & coffee sampler box', description: 'A tasteful sampler of single-origin coffee and specialty teas — a refined client or team thank-you.', base_price: 900, category: CORP, lead_time_days: 4, emotion_tags: ['gratitude', 'appreciation'], occasion_tags: ['client-gifting', 'appreciation'], recipient_tags: ['client', 'team'], product_type: 'handmade' },
]

async function seed() {
  console.log(`Seeding ${PRODUCTS.length} professional gifts...\n`)

  const { data: existing, error: exErr } = await supabase.from('products').select('name')
  if (exErr) {
    console.error('Could not read existing products:', exErr.message)
    process.exit(1)
  }
  const have = new Set((existing || []).map(p => (p.name || '').toLowerCase()))

  let inserted = 0, skipped = 0, failed = 0
  for (const product of PRODUCTS) {
    if (have.has(product.name.toLowerCase())) {
      console.log(`• skipped (already exists): ${product.name}`)
      skipped++
      continue
    }
    const { error } = await supabase
      .from('products')
      .insert([{ ...product, images: [], creator_id: null, is_published: true }])
    if (error) {
      console.error(`✗ ${product.name} — ${error.message}`)
      failed++
    } else {
      console.log(`✓ ${product.name}`)
      inserted++
    }
  }

  console.log(`\nDone. ${inserted} inserted, ${skipped} skipped, ${failed} failed.`)
  if (failed > 0) {
    console.log('If failures mention Row Level Security, run scripts/fix-products-rls.sql first.')
  }
}

seed()
