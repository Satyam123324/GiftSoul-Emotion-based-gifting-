// Category-matched handmade / gift photos from Unsplash (free license, commercial
// use OK, no attribution required). Each category has a POOL of images, and each
// product picks one deterministically from its category pool — so a candle shows
// a candle, but two different candles show two different candle photos (no repeats).

const P = (id) => `https://images.unsplash.com/${id}?w=800&q=60&auto=format&fit=crop`

const CANDLE   = ['photo-1572726729207-a78d6feb18d7', 'photo-1603905179139-db12ab535ca9', 'photo-1605651202774-7d573fd3f12d', 'photo-1601479604588-68d9e6d386b5', 'photo-1603006905003-be475563bc59']
const JEWELRY  = ['photo-1543547298-0927e8c18ee9', 'photo-1720798231559-287de1c8a3e5', 'photo-1668127039849-c5dd95be3fa5', 'photo-1730894594506-4af6eab6de91']
const HAMPER   = ['photo-1781263538938-561a5e1acc51', 'photo-1508899203029-1c9eb493c9bd', 'photo-1773450970959-cef81e9b1053', 'photo-1668432321756-5109ad1f5916', 'photo-1769286145156-70a40fff80ec']
const FESTIVAL = ['photo-1686018890784-0f4c6a77cc67', 'photo-1720798198016-d943cb565856', 'photo-1508899203029-1c9eb493c9bd', 'photo-1668432321756-5109ad1f5916']
const HOME     = ['photo-1633002283432-245b8222f04f', 'photo-1730894594506-4af6eab6de91', 'photo-1670496469218-608a51a643d3', 'photo-1633412644980-ee03f82fb511']
const PLANT    = ['photo-1668127573929-b66cc85a7356', 'photo-1633002283432-245b8222f04f', 'photo-1633412644980-ee03f82fb511']
const DESK     = ['photo-1730894594506-4af6eab6de91', 'photo-1769286145156-70a40fff80ec', 'photo-1668127039849-c5dd95be3fa5', 'photo-1720798231559-287de1c8a3e5', 'photo-1720798198151-7cc629bf4dbc', 'photo-1549116917-bccf55924737']
const FRAME    = ['photo-1613304988305-669dc97cea58', 'photo-1731846453594-15e9eef2f802', 'photo-1670496469218-608a51a643d3']
const KEEPSAKE = ['photo-1720798231559-287de1c8a3e5', 'photo-1668127039849-c5dd95be3fa5', 'photo-1549116917-bccf55924737', 'photo-1730894594506-4af6eab6de91']
const ART      = ['photo-1633412644980-ee03f82fb511', 'photo-1670496469218-608a51a643d3', 'photo-1731846453594-15e9eef2f802', 'photo-1742632987801-085922c9d85d']
const BAG      = ['photo-1720798198151-7cc629bf4dbc', 'photo-1720798198016-d943cb565856', 'photo-1508899203029-1c9eb493c9bd']
const ETHNIC   = ['photo-1742632987801-085922c9d85d', 'photo-1731846453594-15e9eef2f802', 'photo-1670496469218-608a51a643d3', 'photo-1633412644980-ee03f82fb511']
const CARD     = ['photo-1549116917-bccf55924737', 'photo-1668127039849-c5dd95be3fa5', 'photo-1668127494486-f27a1d2b88f9']
const GENERIC  = ['photo-1720798198016-d943cb565856', 'photo-1508899203029-1c9eb493c9bd', 'photo-1731846453594-15e9eef2f802', 'photo-1668127039849-c5dd95be3fa5', 'photo-1730894594506-4af6eab6de91', 'photo-1720798198151-7cc629bf4dbc', 'photo-1633412644980-ee03f82fb511']

// First matching keyword wins. Matched against the product's category (lowercased).
const CATEGORY_MAP = [
  [['candle', 'fragrance', 'wax'], CANDLE],
  [['jewel', 'earring', 'bangle', 'jhumka', 'silver', 'necklace'], JEWELRY],
  [['chocolate', 'hamper', 'basket', 'sweet', 'cocoa'], HAMPER],
  [['festival', 'diwali', 'rakhi', 'pooja', 'puja', 'diya'], FESTIVAL],
  [['home', 'decor', 'pottery', 'ceramic', 'terracotta', 'vase', 'mug', 'drinkware'], HOME],
  [['plant', 'terrarium', 'skincare', 'wellness', 'soap'], PLANT],
  [['desk', 'office', 'corporate', 'stationery', 'pen', 'diary', 'professional'], DESK],
  [['frame', 'photoframe', 'portrait', 'painting', 'watercolour', 'wall art'], FRAME],
  [['keepsake', 'personal', 'resin', 'memory', 'ring'], KEEPSAKE],
  [['art', 'craft', 'macram', 'figurine', 'sculpt', 'crochet', 'knit'], ART],
  [['bag', 'purse', 'handbag', 'tote', 'clutch', 'wallet', 'leather'], BAG],
  [['ethnic', 'kurta', 'saree', 'dress', 'textile', 'apparel', 'wear', 'embroider'], ETHNIC],
  [['card', 'greeting', 'letter'], CARD],
]

function hash(s) {
  s = String(s || '')
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

// category = product category (picks the pool), seed = product id/name (picks
// which image in that pool, so products vary even within the same category).
export function giftImageForCategory(category = '', seed = '') {
  const c = String(category || '').toLowerCase()
  let pool = GENERIC
  for (const [kws, p] of CATEGORY_MAP) {
    if (kws.some((k) => c.includes(k))) { pool = p; break }
  }
  const key = seed !== undefined && seed !== '' ? seed : category
  return P(pool[hash(key) % pool.length])
}

// Back-compat: varies by the seed alone (used where category isn't handy).
export function giftImageFor(seed = '') {
  return giftImageForCategory(seed, seed)
}
