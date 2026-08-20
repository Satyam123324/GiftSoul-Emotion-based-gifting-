// Category-matched handmade / gift photos from Unsplash (free license, commercial
// use OK, no attribution required). Used as a fallback image wherever a product
// hasn't uploaded its own photo — matched to the product's CATEGORY so a candle
// shows a candle, jewelry shows jewelry, etc.

const P = (id) => `https://images.unsplash.com/${id}?w=800&q=60&auto=format&fit=crop`

// First matching keyword wins (checked top to bottom). Keywords are matched
// against the product's category string (label or slug), lowercased.
const CATEGORY_MAP = [
  [['candle', 'fragrance', 'wax'], P('photo-1572726729207-a78d6feb18d7')],
  [['jewel', 'earring', 'bangle', 'jhumka', 'silver', 'necklace'], P('photo-1543547298-0927e8c18ee9')],
  [['chocolate', 'hamper', 'basket', 'sweet', 'cocoa'], P('photo-1781263538938-561a5e1acc51')],
  [['festival', 'diwali', 'rakhi', 'pooja', 'puja', 'diya'], P('photo-1686018890784-0f4c6a77cc67')],
  [['home', 'decor', 'pottery', 'ceramic', 'terracotta', 'vase', 'mug', 'drinkware'], P('photo-1633002283432-245b8222f04f')],
  [['plant', 'terrarium', 'skincare', 'wellness', 'soap'], P('photo-1668127573929-b66cc85a7356')],
  [['desk', 'office', 'corporate', 'stationery', 'pen', 'professional', 'diary'], P('photo-1730894594506-4af6eab6de91')],
  [['frame', 'photoframe', 'portrait', 'painting', 'watercolour', 'wall art'], P('photo-1613304988305-669dc97cea58')],
  [['keepsake', 'personal', 'resin', 'memory', 'ring'], P('photo-1720798231559-287de1c8a3e5')],
  [['art', 'craft', 'macram', 'figurine', 'sculpt', 'crochet', 'knit'], P('photo-1633412644980-ee03f82fb511')],
  [['bag', 'purse', 'handbag', 'tote', 'clutch', 'wallet', 'leather'], P('photo-1720798198151-7cc629bf4dbc')],
  [['ethnic', 'kurta', 'saree', 'dress', 'textile', 'apparel', 'wear', 'embroider'], P('photo-1742632987801-085922c9d85d')],
  [['card', 'greeting', 'letter'], P('photo-1549116917-bccf55924737')],
]

// Varied generic gift photos for anything that doesn't match a category above.
const GENERIC = [
  P('photo-1720798198016-d943cb565856'), // wrapped presents
  P('photo-1508899203029-1c9eb493c9bd'), // gift basket
  P('photo-1731846453594-15e9eef2f802'), // handmade figurines
  P('photo-1668127039849-c5dd95be3fa5'), // green ribbon box
  P('photo-1730894594506-4af6eab6de91'), // wooden gift boxes
]

export function giftImageForCategory(category = '') {
  const c = String(category || '').toLowerCase()
  for (const [kws, url] of CATEGORY_MAP) {
    if (kws.some((k) => c.includes(k))) return url
  }
  let h = 0
  for (let i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) >>> 0
  return GENERIC[h % GENERIC.length]
}

// Back-compat alias: many call sites pass a product's category here.
export function giftImageFor(seed = '') {
  return giftImageForCategory(seed)
}
