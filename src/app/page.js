'use client'
import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { CATEGORIES, RECIPIENTS, categoryIcon, categoryLabel } from './lib/constants'
import { getRemindersSorted } from './lib/reminders'
import AccountMenu from './components/AccountMenu'
import GiftBox3D from './components/GiftBox3D'
import { useAuth, signOut } from './lib/useAuth'
import { giftImageForCategory } from './lib/giftImages'

const EMOTIONS = [
  'love', 'grief', 'celebration', 'gratitude', 'nostalgia',
  'friendship', 'apology', 'new beginnings', 'self-care',
  'pride', 'comfort', 'achievement'
]

// Layout-only positions for the hero's floating cards. They're filled with
// real products at runtime — no fake data.
const CARD_POSITIONS = [
  { top: '18%', left: '8%', rot: '-4deg', delay: '0s' },
  { top: '44%', right: '6%', rot: '3deg', delay: '.15s' },
  { bottom: '16%', left: '14%', rot: '-2deg', delay: '.3s' },
]

function HeroDecorativePanel({ cards = [] }) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    let ticking = false
    const onMove = e => {
      if (!ticking) {
        const clientX = e.clientX
        const clientY = e.clientY
        window.requestAnimationFrame(() => {
          const x = (clientX / window.innerWidth - 0.5) * 18
          const y = (clientY / window.innerHeight - 0.5) * 10
          setMousePos({ x, y })
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  return (
    <div style={{ background: '#F3E8DC', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 30% 60%, rgba(201,154,84,.4) 0%, transparent 60%)' }} />

      {/* Floating word backdrop */}
      {[
        { word: 'hope', size: '5.5rem', top: '8%', left: '8%', delay: '0s' },
        { word: 'joy', size: '3rem', top: '40%', right: '8%', delay: '.4s' },
        { word: 'grief', size: '4rem', bottom: '20%', left: '6%', delay: '.8s' },
        { word: 'care', size: '2.5rem', top: '24%', right: '22%', delay: '.2s' },
        { word: 'gratitude', size: '3.5rem', bottom: '8%', right: '6%', delay: '.6s' },
      ].map(w => (
        <div key={w.word} style={{
          position: 'absolute',
          fontFamily: 'Cormorant Garamond, serif',
          fontStyle: 'italic',
          color: '#C99A54',
          opacity: .14,
          fontSize: w.size,
          top: w.top, left: w.left, right: w.right, bottom: w.bottom,
          pointerEvents: 'none',
          animation: `floatWord 6s ${w.delay} ease-in-out infinite`,
          userSelect: 'none',
        }}>{w.word}</div>
      ))}

      {/* 3D gift box centerpiece */}
      <GiftBox3D />

      {/* Parallax gift cards */}
      {cards.map((c, i) => (
        <div key={c.name} style={{
          position: 'absolute',
          zIndex: 2,
          background: 'white',
          border: '1px solid #E4D3BE',
          borderRadius: '14px',
          padding: '1rem 1.2rem',
          boxShadow: '0 8px 32px rgba(43,32,25,.1)',
          width: '165px',
          top: c.top, left: c.left, right: c.right, bottom: c.bottom,
          transform: `rotate(${c.rot}) translate(${mousePos.x * (i % 2 === 0 ? 0.3 : -0.3)}px, ${mousePos.y * 0.3}px)`,
          transition: 'transform .1s linear',
          animation: `cardFloat ${3 + i * 0.8}s ${c.delay} ease-in-out infinite`,
        }}>
          {c.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.image} alt={c.name} style={{ width: '100%', height: '78px', objectFit: 'cover', borderRadius: '10px', marginBottom: '.6rem' }} />
          ) : (
            <div style={{ fontSize: '1.8rem', marginBottom: '.5rem' }}>{c.icon}</div>
          )}
          <div style={{ fontSize: '.65rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '.3rem' }}>{c.label}</div>
          <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1rem', color: '#2B2019' }}>{c.name}</div>
          <div style={{ fontSize: '.8rem', color: '#B5533C', marginTop: '.2rem' }}>{c.price}</div>
          <div style={{ fontSize: '.68rem', color: '#7C6B60' }}>by {c.by}</div>
        </div>
      ))}
    </div>
  )
}

export default function Home() {
  const [story, setStory] = useState('')
  const [showResult, setShowResult] = useState(false)
  const [upcomingReminder, setUpcomingReminder] = useState(null)
  const { user } = useAuth()
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [featured, setFeatured] = useState([])
  const [creators, setCreators] = useState([])
  const [testimonials, setTestimonials] = useState([])

  // Show real products/creators from the database; fall back to the static
  // samples above while the marketplace is still empty.
  useEffect(() => {
    const BG = ['#F3E8DC', '#EAF1F7', '#F9EAE6', '#EAF3E1', '#F7EAC8', '#EFE3F1']
    const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

    fetch('/api/products')
      .then(r => r.json())
      .then(d => {
        const all = d.products || []
        // Pick a MIX of categories for Featured — one per category first, then
        // fill up to 6 — so the homepage isn't six of the same kind of gift.
        const seen = new Set()
        const picked = []
        for (const p of all) {
          const c = (p.category || 'other').toLowerCase()
          if (!seen.has(c)) { seen.add(c); picked.push(p) }
          if (picked.length >= 6) break
        }
        for (const p of all) {
          if (picked.length >= 6) break
          if (!picked.includes(p)) picked.push(p)
        }
        const list = picked.slice(0, 6)
        if (!list.length) return
        setFeatured(list.map((p, i) => ({
          id: p.id,
          href: `/product/${p.id}`,
          icon: categoryIcon(p.category),
          image: (p.images && p.images[0]) || giftImageForCategory(p.category, p.id || p.name),
          bg: BG[i % BG.length],
          emotion: (p.emotion_tags || []).slice(0, 2).map(cap).join(' · ') || categoryLabel(p.category),
          name: p.name,
          by: p.creators ? `${p.creators.shop_name || p.creators.name || 'GiftSoul'}${p.creators.city ? ' · ' + p.creators.city : ''}` : 'GiftSoul creator',
          price: `₹${Number(p.base_price).toLocaleString('en-IN')}`,
          lead: p.lead_time_days ? `${p.lead_time_days} days` : '',
        })))
      })
      .catch(() => {})

    fetch('/api/creators')
      .then(r => r.json())
      .then(d => {
        const list = (d.creators || []).slice(0, 4)
        if (!list.length) return
        setCreators(list.map((c, i) => ({
          id: c.id,
          href: `/creator/${c.id}`,
          init: ((c.name || c.shop_name || '?').trim()[0] || '?').toUpperCase(),
          bg: BG[i % BG.length],
          name: c.name || c.shop_name || 'A maker',
          shop_name: c.shop_name || '',
          bio: c.bio || '',
          city: c.city || '',
          craft: (c.craft_tags && c.craft_tags[0]) || c.shop_name || 'Handmade',
        })))
      })
      .catch(() => {})

    // Real testimonials from written reviews.
    fetch('/api/reviews')
      .then(r => r.json())
      .then(d => {
        const list = (d.reviews || []).filter(r => (r.comment || '').trim())
        setTestimonials(list.map(r => ({
          stars: '★'.repeat(Math.max(1, Math.min(5, r.rating || 5))),
          text: r.comment,
          name: r.buyer_name || 'A GiftSoul buyer',
          city: r.products?.name ? `on ${r.products.name}` : '',
        })))
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const sorted = getRemindersSorted()
    if (sorted.length > 0 && sorted[0].daysAway <= 30) {
      setUpcomingReminder(sorted[0])
    }
  }, [])
  const [activeEmotion, setActiveEmotion] = useState('love')
  const heroRef = useRef(null)

  // Scroll reveal. Re-runs when featured/creators load so the freshly-rendered
  // real-data cards get observed too (otherwise they'd stay invisible).
  useEffect(() => {
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target) }
      }), { threshold: 0.12 }
    )
    document.querySelectorAll('.reveal:not(.visible)').forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [featured, creators, testimonials])

  // Fill the hero's floating cards with real featured products.
  const floatingCards = featured.slice(0, 3).map((g, i) => ({
    icon: g.icon || '🎁',
    image: g.image,
    label: g.emotion ? `For ${g.emotion.split(' · ')[0].toLowerCase()}` : 'Featured',
    name: g.name,
    price: g.price,
    by: g.by,
    ...CARD_POSITIONS[i],
  }))

  return (
    <div style={{ minHeight: '100vh', background: '#FBF7F2', overflowX: 'hidden' }}>

      {/* ── FIXED TOP BAR (promo strip + nav combined, so they always move as one unit) ── */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 500 }}>

        {/* Promo strip */}
        <div style={{ background: '#2B2019', color: '#FBF7F2', textAlign: 'center', padding: '.55rem 1rem', fontSize: '.75rem', letterSpacing: '.03em' }}>
          Free shipping on your first order · No platform fees for creators <span style={{ color: '#C99A54', marginLeft: '.5rem' }}>· Limited time</span>
        </div>

        {/* Nav — solid background always, so nothing behind it can ever show through or overlap */}
        <nav style={{
          height: '70px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 4rem',
          background: '#FBF7F2',
          boxShadow: '0 1px 0 #E4D3BE',
        }}>
          <Link href="/" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.65rem', fontWeight: 400, color: '#2B2019', textDecoration: 'none' }}>
            Gift<em style={{ fontStyle: 'italic', color: '#B5533C' }}>Soul</em>
          </Link>
          <div className="gs-nav-desktop" style={{ display: 'flex', alignItems: 'center', gap: '2.2rem' }}>
            {[['Browse gifts', '/marketplace'], ['Find a gift (AI)', '/find-gift'], ['Creators', '/creators']].map(([label, href]) => (
              <Link key={label} href={href} style={{ fontSize: '.78rem', letterSpacing: '.12em', textTransform: 'uppercase', color: '#7C6B60', textDecoration: 'none', transition: 'color .2s' }}
                onMouseEnter={e => e.currentTarget.style.color = '#B5533C'}
                onMouseLeave={e => e.currentTarget.style.color = '#7C6B60'}>
                {label}
              </Link>
            ))}

            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                style={{ display: 'flex', alignItems: 'center', gap: '.3rem', fontSize: '.78rem', letterSpacing: '.12em', textTransform: 'uppercase', color: moreMenuOpen ? '#B5533C' : '#7C6B60', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}
              >
                More <span style={{ fontSize: '.7rem', transform: moreMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>▾</span>
              </button>
              {moreMenuOpen && (
                <>
                  <div onClick={() => setMoreMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 900 }} />
                  <div style={{ position: 'absolute', top: 'calc(100% + .8rem)', right: 0, background: 'white', border: '1px solid #E4D3BE', borderRadius: '14px', boxShadow: '0 12px 32px rgba(43,32,25,.12)', minWidth: '210px', padding: '.5rem', zIndex: 901 }}>
                    {[
                      ['👥 Split a gift', '/group-gift'],
                      ['🪞 Wall of moments', '/stories'],
                      ['🧬 Gift DNA', '/gift-dna'],
                      ['🧵 Following', '/following'],
                      ['📅 Reminders', '/reminders'],
                      ['📖 Gift timeline', '/timeline'],
                      ['🏢 Corporate gifting', '/corporate'],
                      ['❓ Help / FAQ', '/faq'],
                    ].map(([label, href]) => (
                      <Link key={href} href={href} onClick={() => setMoreMenuOpen(false)}
                        style={{ display: 'block', padding: '.65rem .8rem', borderRadius: '8px', fontSize: '.83rem', color: '#2B2019', textDecoration: 'none', transition: 'background .15s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#F3E8DC'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        {label}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>

            <Link href="/wishlist" style={{ fontSize: '.78rem', letterSpacing: '.12em', textTransform: 'uppercase', color: '#7C6B60', textDecoration: 'none', transition: 'color .2s' }}
              onMouseEnter={e => e.currentTarget.style.color = '#B5533C'}
              onMouseLeave={e => e.currentTarget.style.color = '#7C6B60'}>
              ♡ Saved
            </Link>
            <AccountMenu />
            <Link href="/creator-register" style={{ padding: '.5rem 1.4rem', background: '#2B2019', color: '#FBF7F2', borderRadius: '2rem', fontSize: '.78rem', letterSpacing: '.1em', textTransform: 'uppercase', textDecoration: 'none', transition: 'background .2s' }}
              onMouseEnter={e => e.currentTarget.style.background = '#B5533C'}
              onMouseLeave={e => e.currentTarget.style.background = '#2B2019'}>
              Join as creator
          </Link>
        </div>

        {/* Mobile hamburger (shown ≤768px via CSS) */}
        <button
          className="gs-nav-toggle"
          onClick={() => setMobileNavOpen(o => !o)}
          aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.6rem', lineHeight: 1, color: '#2B2019', padding: '.2rem .1rem' }}
        >
          {mobileNavOpen ? '✕' : '☰'}
        </button>
      </nav>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="gs-mobile-drawer" style={{ background: '#FBF7F2', borderTop: '1px solid #E4D3BE', boxShadow: '0 14px 26px rgba(43,32,25,.14)', padding: '.4rem 1rem 1.2rem', maxHeight: 'calc(100vh - 116px)', overflowY: 'auto' }}>
          {[
            ['Browse gifts', '/marketplace'],
            ['Find a gift (AI)', '/find-gift'],
            ['Creators', '/creators'],
            ['♡ Saved', '/wishlist'],
            ['Split a gift', '/group-gift'],
            ['Wall of moments', '/stories'],
            ['Gift DNA', '/gift-dna'],
            ['Following', '/following'],
            ['Reminders', '/reminders'],
            ['Gift timeline', '/timeline'],
            ['Corporate gifting', '/corporate'],
            ['Help / FAQ', '/faq'],
          ].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setMobileNavOpen(false)}
              style={{ display: 'block', padding: '.85rem .3rem', fontSize: '.92rem', color: '#2B2019', textDecoration: 'none', borderBottom: '1px solid #EFE4D6' }}>
              {label}
            </Link>
          ))}
          <div style={{ display: 'flex', gap: '.7rem', marginTop: '1.1rem' }}>
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileNavOpen(false)}
                  style={{ flex: 1, textAlign: 'center', padding: '.75rem', border: '1px solid #B5533C', borderRadius: '2rem', color: '#B5533C', textDecoration: 'none', fontSize: '.85rem', fontWeight: 500 }}>
                  Dashboard
                </Link>
                <button onClick={async () => { await signOut(); setMobileNavOpen(false) }}
                  style={{ flex: 1, padding: '.75rem', background: '#2B2019', color: '#FBF7F2', border: 'none', borderRadius: '2rem', fontSize: '.85rem', fontWeight: 500, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileNavOpen(false)}
                  style={{ flex: 1, textAlign: 'center', padding: '.75rem', border: '1px solid #B5533C', borderRadius: '2rem', color: '#B5533C', textDecoration: 'none', fontSize: '.85rem', fontWeight: 500 }}>
                  Log in
                </Link>
                <Link href="/creator-register" onClick={() => setMobileNavOpen(false)}
                  style={{ flex: 1, textAlign: 'center', padding: '.75rem', background: '#2B2019', color: '#FBF7F2', borderRadius: '2rem', textDecoration: 'none', fontSize: '.85rem', fontWeight: 500 }}>
                  Join as creator
                </Link>
              </>
            )}
          </div>
        </div>
      )}
      </div>

      {/* ── HERO ────────────────────────────────────────── */}
      <section ref={heroRef} style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '55% 45%', overflow: 'hidden' }}>

        {/* Left — story input */}
        <div style={{ padding: 'calc(70px + 5rem + 34px) 4rem 5rem 5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>

          {upcomingReminder && (
            <Link href={`/reminders`} style={{ display: 'inline-flex', alignItems: 'center', gap: '.6rem', alignSelf: 'flex-start', marginBottom: '1.6rem', padding: '.55rem 1.1rem', background: '#F7EAC8', border: '1px solid rgba(201,154,84,.4)', borderRadius: '2rem', textDecoration: 'none', animation: 'fadeUp .6s 0s both' }}>
              <span style={{ fontSize: '.9rem' }}>📅</span>
              <span style={{ fontSize: '.8rem', color: '#2B2019' }}>
                <strong>{upcomingReminder.personName}</strong>&apos;s {upcomingReminder.occasion} is in {upcomingReminder.daysAway} day{upcomingReminder.daysAway !== 1 ? 's' : ''} — find a gift →
              </span>
            </Link>
          )}

          <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1.6rem', animation: 'fadeUp .6s .1s both' }}>
            Emotion-based gifting · Made in India
          </p>

          <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(3rem, 5vw, 5.5rem)', fontWeight: 300, lineHeight: 1.06, color: '#2B2019', marginBottom: '1.6rem', animation: 'fadeUp .6s .2s both' }}>
            Every gift tells<br />
            <em style={{ fontStyle: 'italic', color: '#B5533C' }}>someone&apos;s story</em>
          </h1>

          <p style={{ fontSize: '1rem', color: '#7C6B60', lineHeight: 1.8, maxWidth: '440px', fontWeight: 300, marginBottom: '2.8rem', animation: 'fadeUp .6s .3s both' }}>
            Share a moment, a memory, a feeling. Our AI finds handcrafted gifts made by real artisans — chosen for the emotion, not the occasion.
          </p>

          {/* Story box */}
          <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.5rem', maxWidth: '520px', boxShadow: '0 4px 24px rgba(43,32,25,.09)', position: 'relative', animation: 'fadeUp .6s .4s both', transition: 'box-shadow .25s' }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = '0 8px 36px rgba(43,32,25,.13)'}
            onMouseLeave={e => e.currentTarget.style.boxShadow = '0 4px 24px rgba(43,32,25,.09)'}>
            <div style={{ fontSize: '.7rem', letterSpacing: '.14em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '.5rem' }}>Tell us your story</div>
            <textarea
              value={story}
              onChange={e => setStory(e.target.value)}
              placeholder="My best friend just got her dream job after years of trying. She loves plants and always lights a candle while she works. I want something that feels like a warm hug…"
              rows={4}
              style={{ width: '100%', border: 'none', outline: 'none', fontFamily: 'Cormorant Garamond, serif', fontSize: '1.1rem', lineHeight: 1.65, color: '#2B2019', background: 'transparent', resize: 'none' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #E4D3BE', flexWrap: 'wrap', gap: '.8rem' }}>
              <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                {['celebration', 'nostalgia', 'love', 'comfort'].map(tag => (
                  <span key={tag}
                    onClick={e => { const el = e.target; el.dataset.active = el.dataset.active === '1' ? '' : '1'; el.style.background = el.dataset.active === '1' ? '#B5533C' : 'transparent'; el.style.color = el.dataset.active === '1' ? 'white' : '#7C6B60'; el.style.borderColor = el.dataset.active === '1' ? '#B5533C' : '#E4D3BE' }}
                    style={{ padding: '.3rem .9rem', borderRadius: '2rem', fontSize: '.72rem', border: '1px solid #E4D3BE', color: '#7C6B60', cursor: 'pointer', transition: 'all .18s', userSelect: 'none' }}>
                    {tag}
                  </span>
                ))}
              </div>
              <button
                onClick={() => { if (story.length > 8) setShowResult(true) }}
                style={{ padding: '.65rem 1.5rem', background: '#B5533C', color: 'white', border: 'none', borderRadius: '2rem', fontSize: '.82rem', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontWeight: 500, transition: 'all .2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = '#7D3526'; e.currentTarget.style.transform = 'scale(1.03)' }}
                onMouseLeave={e => { e.currentTarget.style.background = '#B5533C'; e.currentTarget.style.transform = 'scale(1)' }}>
                Find gifts →
              </button>
            </div>
          </div>

          {/* Quick result preview */}
          {showResult && (
            <div style={{ marginTop: '1rem', background: '#F3E8DC', border: '1px solid #E4D3BE', borderRadius: '12px', padding: '1.2rem', maxWidth: '520px', animation: 'fadeUp .4s both' }}>
              <div style={{ fontSize: '.68rem', letterSpacing: '.12em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '.8rem' }}>Suggested — celebration + warmth</div>
              <div style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap' }}>
                {[{ icon: '🕯️', name: 'Soy candle', by: "Sneha's Nook", price: '₹480' },
                  { icon: '🌿', name: 'Terrarium kit', by: 'Green Things', price: '₹750' },
                  { icon: '✉️', name: 'Card set', by: 'Paper & Pen', price: '₹320' }
                ].map(g => (
                  <div key={g.name} style={{ flex: 1, minWidth: '110px', background: 'white', borderRadius: '10px', padding: '.8rem', border: '1px solid #E4D3BE' }}>
                    <div style={{ fontSize: '1.4rem', marginBottom: '.3rem' }}>{g.icon}</div>
                    <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1rem', color: '#2B2019' }}>{g.name}</div>
                    <div style={{ fontSize: '.7rem', color: '#7C6B60' }}>{g.by}</div>
                    <div style={{ fontSize: '.78rem', color: '#B5533C', fontWeight: 500, marginTop: '.2rem' }}>{g.price}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '.8rem', textAlign: 'right' }}>
                <Link href="/find-gift" style={{ fontSize: '.78rem', color: '#B5533C', textDecoration: 'none', borderBottom: '1px solid #C99A54' }}>
                  See AI suggestions →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right — animated decorative panel (isolated: mouse tracking lives in its own component so moving the mouse doesn't re-render the whole homepage) */}
        <HeroDecorativePanel cards={floatingCards} />
      </section>

      {/* ── TRUST STRIP ─────────────────────────────────── */}
      <div style={{ background: '#F3E8DC', borderTop: '1px solid #E4D3BE', borderBottom: '1px solid #E4D3BE', padding: '1.25rem 4rem', display: 'flex', gap: '3rem', alignItems: 'center', flexWrap: 'wrap', overflowX: 'auto' }}>
        {[['Verified', 'creators & makers'], ['AI-powered', 'emotion matching'], ['Ships', 'across India'], ['Every gift', 'made by hand'], ['Custom orders', 'welcome']].map(([strong, text], i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.6rem', whiteSpace: 'nowrap' }}>
            {i > 0 && <div style={{ width: 4, height: 4, borderRadius: '50%', background: '#C99A54', flexShrink: 0, marginRight: '-.4rem' }} />}
            <strong style={{ fontSize: '.82rem', color: '#2B2019' }}>{strong}</strong>
            <span style={{ fontSize: '.82rem', color: '#7C6B60' }}>{text}</span>
          </div>
        ))}
      </div>

      {/* ── CHOOSE YOUR GIFTING STYLE ────────────────────── */}
      <section style={{ padding: '6rem 5rem 2rem' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />Shop by style
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', marginBottom: '3rem' }}>
          Choose your <em style={{ fontStyle: 'italic', color: '#B5533C' }}>gifting style</em>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.8rem' }}>
          {[
            { icon: '🎁', title: 'Handmade Gifts', desc: 'Single personalised items, made and delivered just for them.', cta: 'Shop handmade →', href: '/marketplace', bg: '#F3E8DC' },
            { icon: '💌', title: 'AI-Matched Gifts', desc: 'Tell us the story, our AI finds the gift that fits the feeling.', cta: 'Try the AI matcher →', href: '/find-gift', bg: '#EAF3E1' },
            { icon: '🧺', title: 'Gift Hampers', desc: 'Curated boxes with multiple items, for bigger moments.', cta: 'Explore hampers →', href: '/marketplace', bg: '#F9EAE6' },
          ].map((c, i) => (
            <Link key={c.title} href={c.href} className="reveal"
              style={{ background: c.bg, border: '1px solid #E4D3BE', borderRadius: '24px', padding: '2rem', textDecoration: 'none', display: 'block', transition: 'all .25s', transitionDelay: `${i * .08}s` }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 12px 36px rgba(43,32,25,.1)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}>
              <div style={{ fontSize: '2.4rem', marginBottom: '1rem' }}>{c.icon}</div>
              <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.35rem', color: '#2B2019', marginBottom: '.5rem' }}>{c.title}</div>
              <p style={{ fontSize: '.85rem', color: '#7C6B60', lineHeight: 1.6, marginBottom: '1.2rem' }}>{c.desc}</p>
              <span style={{ fontSize: '.8rem', color: '#B5533C', fontWeight: 500 }}>{c.cta}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── OCCASION QUICK-FILTERS ───────────────────────── */}
      <section style={{ padding: '3rem 5rem' }}>
        <h3 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '1.2rem' }}>
          For your occasion
        </h3>
        <div className="reveal" style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap' }}>
          {[['Birthday', 'birthday'], ['Anniversary', 'anniversary'], ['Wedding', 'wedding'], ['Baby Shower', 'babyshower'], ['Housewarming', 'housewarming']].map(([label, val]) => (
            <Link key={val} href={`/marketplace?occasion=${val}`}
              style={{ padding: '.6rem 1.4rem', borderRadius: '2rem', border: '1px solid #E4D3BE', background: 'white', color: '#2B2019', fontSize: '.85rem', textDecoration: 'none', transition: 'all .2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#B5533C'; e.currentTarget.style.color = '#B5533C' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#E4D3BE'; e.currentTarget.style.color = '#2B2019' }}>
              {label}
            </Link>
          ))}
        </div>
      </section>

      {/* ── BUDGET QUICK-FILTERS ─────────────────────────── */}
      <section style={{ padding: '0 5rem 6rem' }}>
        <h3 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '1.2rem' }}>
          Shop under budget
        </h3>
        <div className="reveal" style={{ display: 'flex', gap: '.8rem', flexWrap: 'wrap' }}>
          {[299, 499, 799, 1499].map(v => (
            <Link key={v} href={`/marketplace?maxPrice=${v}`}
              style={{ padding: '.6rem 1.4rem', borderRadius: '2rem', border: '1px solid #E4D3BE', background: '#F3E8DC', color: '#2B2019', fontSize: '.85rem', textDecoration: 'none', transition: 'all .2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#B5533C'; e.currentTarget.style.color = '#B5533C' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#E4D3BE'; e.currentTarget.style.color = '#2B2019' }}>
              Under ₹{v}
            </Link>
          ))}
        </div>
      </section>

      {/* ── SHOP BY CATEGORY ─────────────────────────────── */}
      <section style={{ padding: '2rem 5rem 6rem' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />Every kind of meaningful
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', marginBottom: '3rem' }}>
          Shop by <em style={{ fontStyle: 'italic', color: '#B5533C' }}>category</em>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '1.2rem' }}>
          {CATEGORIES.filter(c => c.value !== 'general').map((c, i) => (
            <Link key={c.value} href={`/marketplace?category=${c.value}`} className="reveal"
              style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '18px', padding: '1.5rem 1.2rem', textDecoration: 'none', textAlign: 'center', transition: 'all .22s', transitionDelay: `${i * .04}s` }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = '#B5533C'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(43,32,25,.08)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = '#E4D3BE'; e.currentTarget.style.boxShadow = 'none' }}>
              <div style={{ fontSize: '2rem', marginBottom: '.7rem' }}>{c.icon}</div>
              <div style={{ fontSize: '.82rem', color: '#2B2019', lineHeight: 1.4 }}>{c.label}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── SHOP BY RECIPIENT ─────────────────────────────── */}
      <section style={{ padding: '2rem 5rem 6rem' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />Who is it for?
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', marginBottom: '3rem' }}>
          Shop by <em style={{ fontStyle: 'italic', color: '#B5533C' }}>who you&apos;re gifting</em>
        </h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {RECIPIENTS.map((r, i) => (
            <Link key={r.value} href={`/marketplace?recipient=${encodeURIComponent(r.value)}`} className="reveal"
              style={{ display: 'flex', alignItems: 'center', gap: '.6rem', background: 'white', border: '1px solid #E4D3BE', borderRadius: '2rem', padding: '.7rem 1.3rem', textDecoration: 'none', transition: 'all .2s', transitionDelay: `${i * .04}s` }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#B5533C'; e.currentTarget.style.background = '#F9EAE6' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#E4D3BE'; e.currentTarget.style.background = 'white' }}>
              <span style={{ fontSize: '1.3rem' }}>{r.icon}</span>
              <span style={{ fontSize: '.85rem', color: '#2B2019' }}>{r.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────── */}
      <section style={{ padding: '7rem 5rem' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />
          How it works
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', marginBottom: '4rem', maxWidth: '520px' }}>
          Gifting that actually <em style={{ fontStyle: 'italic', color: '#B5533C' }}>means something</em>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '3rem' }}>
          {[
            { n: '01', title: 'Share your story', desc: 'Write a few lines about the person, the moment, or the feeling. The more honest, the better.' },
            { n: '02', title: 'AI reads the emotion', desc: 'Our AI understands context, not just keywords — it detects grief, pride, nostalgia and finds what truly fits.' },
            { n: '03', title: 'Get matched to makers', desc: 'Real artisans matched to your emotion. Every gift comes with their story, their craft, their care.' },
          ].map((s, i) => (
            <div key={s.n} className="reveal" style={{ transitionDelay: `${i * .1}s` }}>
              <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '4.5rem', fontWeight: 300, color: '#E4D3BE', lineHeight: 1, marginBottom: '.8rem' }}>{s.n}</div>
              <h3 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '.7rem' }}>{s.title}</h3>
              <p style={{ fontSize: '.88rem', color: '#7C6B60', lineHeight: 1.75, fontWeight: 300 }}>{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="reveal" style={{ marginTop: '3rem' }}>
          <Link href="/find-gift" style={{ padding: '.85rem 2.2rem', background: '#B5533C', color: 'white', borderRadius: '2rem', textDecoration: 'none', fontSize: '.82rem', letterSpacing: '.08em', textTransform: 'uppercase', fontFamily: 'DM Sans, sans-serif', display: 'inline-block', transition: 'all .2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#7D3526'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#B5533C'; e.currentTarget.style.transform = 'translateY(0)' }}>
            Try the AI matcher →
          </Link>
        </div>
      </section>

      {/* ── FEATURED GIFTS ───────────────────────────────── */}
      <section style={{ padding: '5rem', background: '#FBF7F2' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
              <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />Featured gifts
            </p>
            <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019' }}>
              Gifts chosen by <em style={{ fontStyle: 'italic', color: '#B5533C' }}>emotion</em>
            </h2>
          </div>
          <Link href="/marketplace" className="reveal" style={{ padding: '.75rem 1.8rem', border: '1px solid #E4D3BE', borderRadius: '2rem', color: '#2B2019', textDecoration: 'none', fontSize: '.82rem', transition: 'all .2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#B5533C'; e.currentTarget.style.color = '#B5533C' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#E4D3BE'; e.currentTarget.style.color = '#2B2019' }}>
            Browse all →
          </Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '2rem' }}>
          {featured.map((g, i) => (
            <Link key={g.id || g.name} href={g.href || '/product'} className="reveal"
              style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', overflow: 'hidden', textDecoration: 'none', display: 'block', transition: 'all .25s', transitionDelay: `${i * .1}s` }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 12px 40px rgba(43,32,25,.1)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}>
              <div style={{ height: '220px', background: g.bg, overflow: 'hidden' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.image || giftImageForCategory(g.emotion, g.id || g.name)} alt={g.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ padding: '1.25rem' }}>
                <div style={{ fontSize: '.65rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '.5rem' }}>{g.emotion}</div>
                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.2rem', color: '#2B2019', marginBottom: '.3rem' }}>{g.name}</div>
                <div style={{ fontSize: '.72rem', color: '#7C6B60', marginBottom: '.6rem' }}>by {g.by}</div>
                <div style={{ fontSize: '1rem', fontWeight: 500, color: '#2B2019' }}>{g.price} <span style={{ fontSize: '.72rem', color: '#7C6B60', fontWeight: 300 }}>{g.lead}</span></div>
              </div>
            </Link>
          ))}
        </div>
        {featured.length === 0 && (
          <p style={{ fontSize: '.9rem', color: '#7C6B60' }}>New gifts are being added — browse the full marketplace to see everything.</p>
        )}
      </section>

      {/* ── CREATORS ────────────────────────────────────── */}
      <section style={{ background: '#2B2019', padding: '6rem 5rem' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#C99A54' }} />Meet the makers
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#FBF7F2', margin: '1rem 0 3rem' }}>
          Gifts made by <em style={{ fontStyle: 'italic', color: '#C97B63' }}>real hands</em>,<br />in real homes across India
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
          {creators.map((c, i) => (
            <Link key={c.id || c.name} href={c.href || '/creators'} className="reveal"
              style={{ background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)', borderRadius: '20px', padding: '1.4rem', textDecoration: 'none', display: 'block', transition: 'all .22s', transitionDelay: `${i * .08}s` }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,.09)'; e.currentTarget.style.transform = 'translateY(-3px)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,.05)'; e.currentTarget.style.transform = 'translateY(0)' }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Cormorant Garamond, serif', fontSize: '1.2rem', color: '#2B2019', marginBottom: '.9rem' }}>{c.init}</div>
              <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.1rem', color: '#FBF7F2', marginBottom: '.15rem' }}>{c.name}</div>
              <div style={{ fontSize: '.7rem', color: 'rgba(251,247,242,.38)', marginBottom: '.7rem' }}>{c.city}</div>
              <span style={{ fontSize: '.7rem', padding: '.25rem .7rem', background: 'rgba(201,154,84,.15)', border: '1px solid rgba(201,154,84,.25)', borderRadius: '2rem', color: '#C99A54' }}>{c.craft}</span>
            </Link>
          ))}
        </div>
        {creators.length === 0 && (
          <p style={{ fontSize: '.9rem', color: 'rgba(251,247,242,.55)', marginBottom: '2rem' }}>Our makers are just getting started — browse all creators to meet them.</p>
        )}
        <div className="reveal" style={{ textAlign: 'center' }}>
          <Link href="/creators" style={{ display: 'inline-block', padding: '.85rem 2.2rem', border: '1px solid rgba(251,247,242,.3)', borderRadius: '2rem', color: '#FBF7F2', textDecoration: 'none', fontSize: '.82rem', transition: 'all .2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#C99A54'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(251,247,242,.3)'}>
            Browse all creators →
          </Link>
        </div>
      </section>

      {/* ── EMOTIONS ────────────────────────────────────── */}
      <section style={{ padding: '7rem 5rem', display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '5rem', alignItems: 'center' }}>
        <div>
          <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
            <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />Browse by feeling
          </p>
          <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', margin: '1rem 0 1.2rem' }}>
            Don&apos;t know what to get? Start with <em style={{ fontStyle: 'italic', color: '#B5533C' }}>how you feel</em>
          </h2>
          <p className="reveal" style={{ fontSize: '.9rem', color: '#7C6B60', lineHeight: 1.8, fontWeight: 300, maxWidth: '380px', marginBottom: '2rem' }}>
            Every gift on GiftSoul is tagged by the human emotion it suits best.
          </p>
          <Link href="/marketplace" className="reveal" style={{ padding: '.85rem 2.2rem', background: '#2B2019', color: '#FBF7F2', borderRadius: '2rem', textDecoration: 'none', fontSize: '.82rem', display: 'inline-block', transition: 'all .2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#B5533C'; e.currentTarget.style.transform = 'translateY(-2px)' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#2B2019'; e.currentTarget.style.transform = 'translateY(0)' }}>
            Explore marketplace →
          </Link>
        </div>
        <div className="reveal" style={{ background: '#F3E8DC', border: '1px solid #E4D3BE', borderRadius: '32px', padding: '2.5rem', display: 'flex', flexWrap: 'wrap', gap: '.8rem' }}>
          {EMOTIONS.map((em, i) => (
            <button key={em}
              onClick={() => setActiveEmotion(em)}
              style={{
                fontFamily: 'Cormorant Garamond, serif', fontStyle: 'italic',
                borderRadius: '2rem', border: '1px solid #E4D3BE',
                background: activeEmotion === em ? '#B5533C' : 'white',
                color: activeEmotion === em ? 'white' : '#2B2019',
                cursor: 'pointer', transition: 'all .2s',
                fontSize: em.length > 8 ? '.88rem' : '1.1rem',
                padding: '.45rem 1.2rem',
                transform: activeEmotion === em ? 'scale(1.05)' : 'scale(1)',
                animationDelay: `${i * .05}s`,
              }}>
              {em}
            </button>
          ))}
        </div>
      </section>

      {/* ── TRUST / GUARANTEE ─────────────────────────────── */}
      <section style={{ padding: '7rem 5rem', background: '#2B2019' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'start' }}>
          <div className="reveal">
            <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
              <span style={{ display: 'block', width: 24, height: 1, background: '#C99A54' }} />Why trust us
            </p>
            <h2 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(1.8rem,3vw,2.6rem)', fontWeight: 300, color: '#FBF7F2', marginBottom: '1.3rem', lineHeight: 1.2 }}>
              Some moments are <em style={{ fontStyle: 'italic', color: '#C97B63' }}>too important</em> to get wrong.
            </h2>
            <p style={{ fontSize: '.92rem', color: 'rgba(251,247,242,.55)', lineHeight: 1.8, maxWidth: '420px' }}>
              You&apos;re not just ordering a gift — you&apos;re trusting us with a memory, a deadline, and someone you care about. We take that seriously.
            </p>
          </div>
          <div className="reveal" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
            {[
              'Verified creators and skilled artisans',
              'On-time delivery, or a full refund',
              'Clear tracking from order to delivery',
              'Real human support whenever something feels off',
            ].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: '.9rem' }}>
                <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'rgba(201,154,84,.15)', border: '1px solid rgba(201,154,84,.35)', color: '#C99A54', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.7rem', flexShrink: 0, marginTop: '.1rem' }}>✓</span>
                <span style={{ fontSize: '.95rem', color: '#FBF7F2' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SELLER SPOTLIGHT ──────────────────────────────── */}
      <section style={{ padding: '6rem 5rem', background: '#FBF7F2' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />Meet our top sellers
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', marginBottom: '3rem' }}>
          Trusted creators, <em style={{ fontStyle: 'italic', color: '#B5533C' }}>real stories</em>
        </h2>
        {creators.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
            {creators.slice(0, 3).map((s, i) => (
              <div key={s.id || s.name} className="reveal" style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '2rem', transitionDelay: `${i * .1}s` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.2rem' }}>
                  <div style={{ width: 52, height: 52, borderRadius: '50%', background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Cormorant Garamond, serif', fontSize: '1.3rem', color: '#2B2019', flexShrink: 0 }}>{s.init}</div>
                  <div>
                    <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.1rem', color: '#2B2019' }}>{s.shop_name || s.name}</div>
                    <div style={{ fontSize: '.75rem', color: '#7C6B60' }}>{s.name}{s.city ? ` · ${s.city}` : ''}</div>
                  </div>
                </div>
                <p style={{ fontFamily: 'Cormorant Garamond, serif', fontStyle: 'italic', fontSize: '1.05rem', lineHeight: 1.7, color: '#2B2019' }}>
                  &ldquo;{s.bio || `Handcrafted ${(s.craft || 'gifts').toLowerCase()}, made with heart.`}&rdquo;
                </p>
              </div>
            ))}
          </div>
        )}
        <div className="reveal" style={{ marginTop: '2.5rem' }}>
          <Link href="/creator-register" style={{ fontSize: '.85rem', color: '#B5533C', textDecoration: 'none', borderBottom: '1px solid #B5533C' }}>
            Join our seller community →
          </Link>
        </div>
      </section>

      {/* ── TESTIMONIALS (real reviews; hidden until there are some) ── */}
      {testimonials.length > 0 && (
      <section style={{ padding: '7rem 5rem', background: '#F3E8DC' }}>
        <p className="reveal" style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '.6rem' }}>
          <span style={{ display: 'block', width: 24, height: 1, background: '#B5533C' }} />What people say
        </p>
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,3.5vw,3.2rem)', fontWeight: 300, color: '#2B2019', marginTop: '.8rem', marginBottom: '3rem' }}>
          Stories behind <em style={{ fontStyle: 'italic', color: '#B5533C' }}>the gifts</em>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
          {testimonials.map((t, i) => (
            <div key={i} className="reveal"
              style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '2rem', transitionDelay: `${i * .1}s` }}>
              <div style={{ color: '#B5533C', marginBottom: '1rem', fontSize: '.9rem' }}>{t.stars}</div>
              <p style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.05rem', lineHeight: 1.7, color: '#2B2019', marginBottom: '1.2rem', fontStyle: 'italic' }}>{t.text}</p>
              <div style={{ fontSize: '.78rem', color: '#7C6B60' }}>
                <strong style={{ color: '#2B2019', fontWeight: 500 }}>{t.name}</strong>{t.city ? ` · ${t.city}` : ''}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* ── CTA ─────────────────────────────────────────── */}
      <section style={{ padding: '7rem 5rem', textAlign: 'center', background: '#B5533C', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, rgba(255,255,255,.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <h2 className="reveal" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(2rem,4vw,3.5rem)', fontWeight: 300, color: 'white', marginBottom: '1rem' }}>
          Start with a story.<br />We&apos;ll find the <em style={{ color: 'rgba(255,255,255,.65)' }}>perfect gift</em>
        </h2>
        <p className="reveal" style={{ fontSize: '1rem', color: 'rgba(255,255,255,.75)', marginBottom: '2.5rem', maxWidth: '480px', margin: '0 auto 2.5rem' }}>
          No more guessing. No more gift cards. Just the right thing, made by hand.
        </p>
        <div className="reveal" style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/find-gift" style={{ padding: '.85rem 2rem', border: '1px solid rgba(255,255,255,.4)', borderRadius: '2rem', color: 'white', textDecoration: 'none', fontSize: '.82rem', transition: 'all .2s' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'white'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,.4)'}>
            Tell your story →
          </Link>
          <Link href="/creator-register" style={{ padding: '.85rem 2rem', background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.3)', borderRadius: '2rem', color: 'white', textDecoration: 'none', fontSize: '.82rem', transition: 'all .2s' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.25)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,.15)'}>
            Join as a creator
          </Link>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────── */}
      <footer style={{ background: '#2B2019', padding: '5rem 4rem 2.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr 1fr 1fr 1fr 1.1fr', gap: '2.5rem', marginBottom: '3rem', paddingBottom: '3rem', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
          <div>
            <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2rem', fontWeight: 300, color: '#FBF7F2' }}>Gift<em style={{ fontStyle: 'italic', color: '#C97B63' }}>Soul</em></div>
            <div style={{ fontSize: '.82rem', color: 'rgba(251,247,242,.38)', marginTop: '.5rem', lineHeight: 1.6 }}>Heartcrafted with love and care.<br />Meaningful gifts for your special moments.</div>
            <div style={{ marginTop: '1rem', fontSize: '.78rem', color: 'rgba(251,247,242,.4)', lineHeight: 1.8 }}>
              hello@giftsoul.in<br />Bengaluru, India
            </div>
          </div>
          {[
            { title: 'Shop', links: [['All gifts', '/marketplace'], ['By emotion', '/marketplace'], ['Creators', '/creators'], ['AI gift finder', '/find-gift'], ['Corporate gifting', '/corporate']] },
            { title: 'Support', links: [['Help center', '/faq'], ['Shipping policy', '/faq'], ['Returns & refunds', '/faq'], ['Order tracking', '/faq']] },
            { title: 'Seller', links: [['Become a creator', '/creator-register'], ['Seller login', '/login'], ['Seller dashboard', '/dashboard'], ['Fees — it\u2019s free', '#']] },
            { title: 'Legal', links: [['Privacy policy', '#'], ['Terms of service', '#'], ['Cookie policy', '#']] },
          ].map(col => (
            <div key={col.title}>
              <h4 style={{ fontSize: '.68rem', letterSpacing: '.16em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '1.1rem' }}>{col.title}</h4>
              {col.links.map(([label, href]) => (
                <Link key={label} href={href} style={{ display: 'block', fontSize: '.85rem', color: 'rgba(251,247,242,.45)', textDecoration: 'none', marginBottom: '.55rem', transition: 'color .2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'rgba(251,247,242,.9)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(251,247,242,.45)'}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
          <div>
            <h4 style={{ fontSize: '.68rem', letterSpacing: '.16em', textTransform: 'uppercase', color: '#C99A54', marginBottom: '1.1rem' }}>Newsletter</h4>
            <p style={{ fontSize: '.8rem', color: 'rgba(251,247,242,.45)', lineHeight: 1.6, marginBottom: '.9rem' }}>New creators &amp; gift ideas, once in a while.</p>
            <div style={{ display: 'flex', gap: '.5rem' }}>
              <input
                type="email"
                placeholder="Your email"
                style={{ flex: 1, minWidth: 0, padding: '.55rem .8rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,.15)', background: 'rgba(255,255,255,.06)', color: '#FBF7F2', fontSize: '.78rem', outline: 'none' }}
              />
              <button style={{ padding: '.55rem 1rem', borderRadius: '10px', border: 'none', background: '#B5533C', color: 'white', fontSize: '.78rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                Subscribe
              </button>
            </div>
            <div style={{ display: 'flex', gap: '.7rem', marginTop: '1.2rem' }}>
              {['Instagram', 'Facebook', 'LinkedIn'].map(s => (
                <span key={s} style={{ width: '30px', height: '30px', borderRadius: '50%', border: '1px solid rgba(255,255,255,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.68rem', color: 'rgba(251,247,242,.5)' }} title={s}>
                  {s[0]}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '.75rem', color: 'rgba(251,247,242,.28)', flexWrap: 'wrap', gap: '1rem' }}>
          <span>© 2026 GiftSoul. Made with love in India.</span>
          <div style={{ display: 'flex', gap: '.8rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {['Verified · SSL Secure', 'UPI', 'Visa', 'Mastercard'].map(b => (
              <span key={b} style={{ padding: '.3rem .7rem', border: '1px solid rgba(255,255,255,.1)', borderRadius: '6px', fontSize: '.68rem', color: 'rgba(251,247,242,.4)' }}>{b}</span>
            ))}
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(22px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes floatWord {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50%       { transform: translateY(-12px) rotate(1deg); }
        }
        @keyframes cardFloat {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-10px); }
        }
        .reveal {
          opacity: 0; transform: translateY(24px);
          transition: opacity .65s cubic-bezier(0.22,1,0.36,1), transform .65s cubic-bezier(0.22,1,0.36,1);
        }
        .reveal.visible { opacity: 1; transform: translateY(0); }
        @media (max-width: 900px) {
          section[style*="grid-template-columns: 55%"] { grid-template-columns: 1fr !important; }
          section[style*="grid-template-columns: 1fr 1.2fr"] { grid-template-columns: 1fr !important; }
          section[style*="grid-template-columns: 1fr 1fr"] { grid-template-columns: 1fr !important; }
          nav { padding: 0 1.5rem !important; }
          section { padding-left: 1.5rem !important; padding-right: 1.5rem !important; }
          footer { padding: 3rem 1.5rem 2rem !important; }
          footer > div:first-child { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </div>
  )
}