// Curated handmade / gift photos from Unsplash (free license, commercial use OK,
// no attribution required). Used as a nice fallback image wherever a product or
// creator hasn't uploaded their own photo — so cards show real imagery, not emoji.

const P = (id) => `https://images.unsplash.com/${id}?w=800&q=60&auto=format&fit=crop`

export const GIFT_IMAGES = [
  P('photo-1549116917-bccf55924737'), // ribbon on a card
  P('photo-1633412644980-ee03f82fb511'), // colourful handmade figurines
  P('photo-1633002283432-245b8222f04f'), // handmade tea set
  P('photo-1670496469218-608a51a643d3'), // colourful figurines
  P('photo-1730894594506-4af6eab6de91'), // wooden gift boxes
  P('photo-1720798198016-d943cb565856'), // wrapped presents
  P('photo-1543547298-0927e8c18ee9'), // floral jewelry box
  P('photo-1720798231559-287de1c8a3e5'), // ring gift box
  P('photo-1686018890784-0f4c6a77cc67'), // painted elephant craft
  P('photo-1731846453594-15e9eef2f802'), // handmade figurines
  P('photo-1742632987801-085922c9d85d'), // artisan crafts market
  P('photo-1720798198151-7cc629bf4dbc'), // gift pouches
]

// Deterministic pick so a given product/creator always shows the same image.
export function giftImageFor(seed = '') {
  const s = String(seed || '')
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return GIFT_IMAGES[h % GIFT_IMAGES.length]
}
