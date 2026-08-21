'use client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import ImageUpload from '../components/ImageUpload'
import { useRequireAuth } from '../lib/useRequireAuth'
import { supabase } from '../lib/supabase'
import { CATEGORIES, EMOTIONS, OCCASIONS, RECIPIENTS } from '../lib/constants'

export default function Dashboard() {
  const { user, loading: authLoading } = useRequireAuth()
  const [creatorProfile, setCreatorProfile] = useState(null)

  useEffect(() => {
    if (!user) return
    fetch(`/api/creators?user_id=${user.id}`)
      .then(res => res.json())
      .then(data => setCreatorProfile(data.creator || null))
      .catch(() => {})
  }, [user])

  const [activeTab, setActiveTab] = useState('overview')
  const [toggles, setToggles] = useState({ candle: true, rose: true, gift: false })

  const [showAddForm, setShowAddForm] = useState(false)
  const [newProduct, setNewProduct] = useState({
    name: '', price: '', category: '', description: '', images: [], product_type: 'handmade',
    emotion_tags: [], occasion_tags: [], recipient_tags: [], lead_time_days: '5',
  })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [rawEnquiries, setRawEnquiries] = useState([])

  // Load this creator's real orders, products and enquiries.
  useEffect(() => {
    if (!creatorProfile?.id) return

    fetch(`/api/orders?creator_id=${creatorProfile.id}`)
      .then(res => res.json())
      .then(data => setOrders(data.orders || []))
      .catch(() => {})
      .finally(() => setOrdersLoading(false))

    fetch(`/api/products?creator_id=${creatorProfile.id}`)
      .then(res => res.json())
      .then(data => setProducts((data.products || []).map(p => ({
        id: p.id,
        key: p.id,
        icon: (p.images && p.images[0]) ? null : '🎁',
        image: (p.images && p.images[0]) || null,
        bg: '#FBF7F2',
        name: p.name,
        price: `₹${Number(p.base_price).toLocaleString('en-IN')}`,
        sales: 0,
        views: 0,
        product_type: p.product_type || 'handmade',
      }))))
      .catch(() => {})

    fetch(`/api/enquiries?creator_id=${creatorProfile.id}`)
      .then(res => res.json())
      .then(data => setRawEnquiries(data.enquiries || []))
      .catch(() => {})
  }, [creatorProfile])

  // Real stats. /api/orders already returns only paid orders.
  const earnings = orders.reduce((sum, o) => sum + (o.amount || 0), 0) / 100
  const stats = [
    { label: 'Total earnings', val: `₹${earnings.toLocaleString('en-IN')}`, change: orders.length ? `across ${orders.length} order${orders.length !== 1 ? 's' : ''}` : 'No sales yet', up: earnings > 0 ? true : null },
    { label: 'Total sales', val: String(orders.length), change: orders.length ? 'paid orders' : 'No sales yet', up: orders.length > 0 ? true : null },
    { label: 'Listings', val: String(products.length), change: products.length ? 'live products' : 'Add your first product', up: null },
    { label: 'Avg. rating', val: '—', change: 'No reviews yet', up: null },
  ]

  // Real enquiries mapped to the display shape used below.
  const enquiries = rawEnquiries.map(e => ({
    name: e.buyer_name || 'Someone',
    city: e.buyer_phone || '',
    msg: e.message || e.personalisation_note || '',
    product: '',
    status: (!e.status || e.status === 'new') ? 'new' : 'replied',
    date: e.created_at ? new Date(e.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '',
  }))
  const newEnquiryCount = enquiries.filter(e => e.status === 'new').length

  const sidebarItems = [
    { id: 'overview', label: '📊 Dashboard' },
    { id: 'orders', label: '💳 Orders', badge: orders.length || undefined },
    { id: 'enquiries', label: '✉️ Enquiries', badge: newEnquiryCount || undefined },
    { id: 'products', label: '🎁 My products' },
    { id: 'profile', label: '👤 Edit profile' },
  ]

  // ---- Edit profile (real, pre-filled + saved) ----
  const [profileForm, setProfileForm] = useState({ name: '', shop_name: '', city: '', instagram: '', bio: '', photo_url: '', cover_url: '' })
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    if (!creatorProfile) return
    setProfileForm({
      name: creatorProfile.name || '',
      shop_name: creatorProfile.shop_name || '',
      city: creatorProfile.city || '',
      instagram: creatorProfile.instagram || '',
      bio: creatorProfile.bio || '',
      photo_url: creatorProfile.photo_url || '',
      cover_url: creatorProfile.cover_url || '',
    })
  }, [creatorProfile])

  const updateProfile = (k, v) => setProfileForm(f => ({ ...f, [k]: v }))

  async function handleSaveProfile() {
    if (!user) return
    setProfileSaving(true); setProfileError(''); setProfileSaved(false)
    try {
      const res = await fetch('/api/creators', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, ...profileForm, is_active: true }),
      })
      const data = await res.json()
      if (data.error) {
        setProfileError(data.error)
      } else {
        setCreatorProfile(data.creator || creatorProfile)
        setProfileSaved(true)
        setTimeout(() => setProfileSaved(false), 3000)
      }
    } catch {
      setProfileError('Could not save. Please try again.')
    } finally {
      setProfileSaving(false)
    }
  }

  async function handleDeleteProduct(p) {
    if (typeof window !== 'undefined' && !window.confirm(`Remove "${p.name}"? This can't be undone.`)) return
    if (p.id) {
      try {
        await fetch(`/api/products?id=${p.id}&creator_id=${creatorProfile?.id || ''}`, { method: 'DELETE' })
      } catch { /* ignore; still remove locally */ }
    }
    setProducts(prev => prev.filter(x => x.key !== p.key))
  }

  async function handleSaveProduct() {
    if (!newProduct.name.trim() || !newProduct.price.trim()) {
      setSaveError('Please add a product name and price.')
      return
    }
    setSaveError('')
    setSaving(true)

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProduct.name,
          description: newProduct.description,
          base_price: parseInt(newProduct.price.replace(/[^\d]/g, ''), 10) || 0,
          category: newProduct.category || 'General',
          images: newProduct.images,
          product_type: newProduct.product_type,
          emotion_tags: newProduct.emotion_tags,
          occasion_tags: newProduct.occasion_tags,
          recipient_tags: newProduct.recipient_tags,
          lead_time_days: parseInt(newProduct.lead_time_days, 10) || 5,
          creator_id: creatorProfile?.id || null,
        })
      })
      const data = await res.json()

      if (data.error) {
        setSaveError(data.error)
      } else {
        setProducts(p => [
          {
            icon: newProduct.images[0] ? null : '🎁',
            image: newProduct.images[0] || null,
            bg: '#FBF7F2',
            name: newProduct.name,
            price: `₹${newProduct.price}`,
            sales: 0,
            views: 0,
            key: `new-${Date.now()}`,
            product_type: newProduct.product_type,
          },
          ...p
        ])
        setSaveSuccess(true)
        setNewProduct({ name: '', price: '', category: '', description: '', images: [], product_type: 'handmade', emotion_tags: [], occasion_tags: [], recipient_tags: [], lead_time_days: '5' })
        setTimeout(() => { setShowAddForm(false); setSaveSuccess(false) }, 1200)
      }
    } catch (e) {
      setSaveError('Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  // ---- AUTH GATES ----
  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FBF7F2' }}>
        <p style={{ color: '#7C6B60', fontFamily: 'DM Sans, sans-serif' }}>Loading...</p>
      </div>
    )
  }
  if (!user) return null
  // ---------------------

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '240px 1fr', background: '#FBF7F2' }}>

      {/* SIDEBAR */}
      <div style={{ background: '#2B2019', position: 'sticky', top: 0, height: '100vh', overflow: 'auto' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,.07)', marginBottom: '1.5rem' }}>
          <Link href="/" style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.4rem', fontWeight: 400, color: '#FBF7F2', textDecoration: 'none', display: 'block', marginBottom: '1.2rem' }}>
            Gift<em style={{ fontStyle: 'italic', color: '#C99A54' }}>Soul</em>
          </Link>
          <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#F3E8DC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Cormorant Garamond, serif', fontSize: '1.2rem', color: '#2B2019', marginBottom: '.7rem', overflow: 'hidden' }}>
            {creatorProfile?.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={creatorProfile.photo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (user.email || '?')[0].toUpperCase()}
          </div>
          <div style={{ fontSize: '.9rem', color: '#FBF7F2', fontWeight: 500, wordBreak: 'break-all' }}>{user.email}</div>
        </div>
        <div>
          <div style={{ fontSize: '.62rem', letterSpacing: '.15em', textTransform: 'uppercase', color: 'rgba(251,247,242,.25)', padding: '.8rem 1.5rem .4rem' }}>Overview</div>
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '.8rem', width: '100%', padding: '.65rem 1.5rem',
                fontSize: '.82rem', color: activeTab === item.id ? '#FBF7F2' : 'rgba(251,247,242,.45)',
                background: activeTab === item.id ? 'rgba(255,255,255,.07)' : 'transparent', border: 'none',
                borderRight: activeTab === item.id ? '2px solid #B5533C' : '2px solid transparent',
                cursor: 'pointer', textAlign: 'left', fontFamily: 'DM Sans, sans-serif'
              }}
            >
              {item.label}
              {item.badge && <span style={{ background: '#B5533C', color: 'white', fontSize: '.62rem', padding: '.15rem .5rem', borderRadius: '10px', marginLeft: 'auto' }}>{item.badge}</span>}
            </button>
          ))}
          <div style={{ padding: '1.5rem', marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,.07)' }}>
            <Link href={creatorProfile?.id ? `/creator/${creatorProfile.id}` : '/creators'} style={{ fontSize: '.78rem', color: 'rgba(251,247,242,.45)', textDecoration: 'none', display: 'block', marginBottom: '.5rem' }}>View my shop →</Link>
            <Link href="/" style={{ fontSize: '.78rem', color: 'rgba(251,247,242,.45)', textDecoration: 'none', display: 'block', marginBottom: '.5rem' }}>← Back to GiftSoul</Link>
            <button
              onClick={handleLogout}
              style={{ fontSize: '.78rem', color: 'rgba(251,247,242,.45)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0, fontFamily: 'DM Sans, sans-serif' }}
            >
              Log out
            </button>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div style={{ padding: '2.5rem', overflowY: 'auto' }}>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div>
            <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '.5rem' }}>Creator dashboard</p>
            <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '2rem' }}>
              Good morning, <em style={{ fontStyle: 'italic', color: '#B5533C' }}>{user.email.split('@')[0]}</em>
            </h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '1.2rem', marginBottom: '2rem' }}>
              {stats.map(s => (
                <div key={s.label} style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '16px', padding: '1.25rem 1.4rem' }}>
                  <div style={{ fontSize: '.68rem', letterSpacing: '.12em', textTransform: 'uppercase', color: '#7C6B60', marginBottom: '.5rem' }}>{s.label}</div>
                  <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2.2rem', fontWeight: 400, color: '#2B2019', lineHeight: 1 }}>{s.val}</div>
                  <div style={{ fontSize: '.72rem', marginTop: '.4rem', color: s.up === true ? '#4A6B3C' : s.up === false ? '#B5533C' : '#7C6B60' }}>{s.change}</div>
                </div>
              ))}
            </div>

            <div style={{ background: '#F3E8DC', border: '1px solid #E4D3BE', borderRadius: '16px', padding: '1rem 1.2rem', display: 'flex', alignItems: 'flex-start', gap: '.8rem', marginBottom: '1.5rem' }}>
              <div style={{ width: '32px', height: '32px', background: '#B5533C', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '.75rem', color: 'white', flexShrink: 0, fontWeight: 600 }}>AI</div>
              <div style={{ fontSize: '.82rem', color: '#7C6B60', lineHeight: 1.6 }}>
                <strong style={{ color: '#2B2019' }}>Tip:</strong> GiftSoul&apos;s AI matches gifts to the emotion in a buyer&apos;s story — so the richer and more heartfelt your product descriptions and emotion tags, the more often your work gets recommended. Keep your listings up to date to reach more gift-seekers.
              </div>
            </div>

            <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.5rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.3rem', color: '#2B2019' }}>Recent enquiries</div>
                <button onClick={() => setActiveTab('enquiries')} style={{ fontSize: '.78rem', color: '#B5533C', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>View all →</button>
              </div>
              {enquiries.length === 0 && (
                <p style={{ fontSize: '.85rem', color: '#7C6B60', padding: '.5rem 0' }}>No enquiries yet. When a buyer asks about one of your gifts, it&apos;ll show up here.</p>
              )}
              {enquiries.slice(0, 3).map((e, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '1rem', alignItems: 'center', padding: '.9rem 0', borderBottom: i < 2 ? '1px solid #E4D3BE' : 'none' }}>
                  <div>
                    <div style={{ fontSize: '.88rem', fontWeight: 500, color: '#2B2019' }}>{e.name}{e.city ? ` · ${e.city}` : ''}</div>
                    <div style={{ fontSize: '.78rem', color: '#7C6B60', fontStyle: 'italic', marginTop: '.1rem' }}>&quot;{e.msg}&quot;</div>
                  </div>
                  <span style={{ fontSize: '.68rem', padding: '.22rem .8rem', borderRadius: '2rem', background: e.status === 'new' ? 'rgba(181,83,60,.1)' : 'rgba(74,107,60,.1)', border: `1px solid ${e.status === 'new' ? 'rgba(181,83,60,.25)' : 'rgba(74,107,60,.25)'}`, color: e.status === 'new' ? '#B5533C' : '#4A6B3C', whiteSpace: 'nowrap' }}>{e.status === 'new' ? 'New' : 'Replied'}</span>
                  <button style={{ padding: '.3rem .8rem', borderRadius: '2rem', fontSize: '.72rem', border: '1px solid #E4D3BE', background: 'transparent', color: '#7C6B60', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Reply</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ENQUIRIES */}
        {activeTab === 'orders' && (
          <div>
            <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '.5rem' }}>Real, paid orders</p>
            <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '2rem' }}>Your <em style={{ color: '#B5533C' }}>orders</em></h1>

            {!creatorProfile && (
              <p style={{ fontSize: '.85rem', color: '#7C6B60' }}>Complete your creator profile to start receiving orders.</p>
            )}

            {creatorProfile && ordersLoading && (
              <p style={{ fontSize: '.85rem', color: '#7C6B60' }}>Loading orders...</p>
            )}

            {creatorProfile && !ordersLoading && orders.length === 0 && (
              <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '2.5rem', textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', marginBottom: '.8rem' }}>💳</div>
                <p style={{ fontSize: '.9rem', color: '#2B2019' }}>No paid orders yet.</p>
                <p style={{ fontSize: '.8rem', color: '#7C6B60', marginTop: '.3rem' }}>Once a buyer completes checkout for one of your gifts, it'll show up here.</p>
              </div>
            )}

            {creatorProfile && !ordersLoading && orders.length > 0 && (
              <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.5rem' }}>
                {orders.map((o, i) => (
                  <div key={o.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '1rem', alignItems: 'center', padding: '.9rem 0', borderBottom: i < orders.length - 1 ? '1px solid #E4D3BE' : 'none' }}>
                    <div>
                      <div style={{ fontSize: '.88rem', fontWeight: 500, color: '#2B2019' }}>{o.buyer_name}</div>
                      <div style={{ fontSize: '.78rem', color: '#7C6B60', marginTop: '.1rem' }}>{o.products?.name || 'Gift'} · Qty {o.quantity}</div>
                      {o.personalisation_note && (
                        <div style={{ fontSize: '.75rem', color: '#C99A54', fontStyle: 'italic', marginTop: '.1rem' }}>&quot;{o.personalisation_note}&quot;</div>
                      )}
                    </div>
                    <span style={{ fontSize: '.7rem', color: '#7C6B60', whiteSpace: 'nowrap' }}>
                      {new Date(o.paid_at || o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                    <span style={{ fontSize: '.9rem', fontWeight: 500, color: '#2B2019', whiteSpace: 'nowrap' }}>₹{(o.amount / 100).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'enquiries' && (
          <div>
            <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '.5rem' }}>Inbox</p>
            <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '2rem' }}>Your <em style={{ color: '#B5533C' }}>enquiries</em></h1>
            <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.5rem' }}>
              {enquiries.length === 0 && (
                <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                  <div style={{ fontSize: '1.8rem', marginBottom: '.5rem' }}>✉️</div>
                  <p style={{ fontSize: '.9rem', color: '#2B2019' }}>No enquiries yet.</p>
                  <p style={{ fontSize: '.8rem', color: '#7C6B60', marginTop: '.3rem' }}>When a buyer asks about one of your gifts, their message lands here.</p>
                </div>
              )}
              {enquiries.map((e, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '1rem', alignItems: 'center', padding: '.9rem 0', borderBottom: i < enquiries.length - 1 ? '1px solid #E4D3BE' : 'none' }}>
                  <div>
                    <div style={{ fontSize: '.88rem', fontWeight: 500, color: '#2B2019' }}>{e.name}{e.city ? ` · ${e.city}` : ''}</div>
                    <div style={{ fontSize: '.78rem', color: '#7C6B60', fontStyle: 'italic', marginTop: '.1rem' }}>&quot;{e.msg}&quot;</div>
                    <div style={{ fontSize: '.72rem', color: '#C99A54', marginTop: '.2rem' }}>{e.product}</div>
                  </div>
                  <span style={{ fontSize: '.7rem', color: '#7C6B60', whiteSpace: 'nowrap' }}>{e.date}</span>
                  <span style={{ fontSize: '.68rem', padding: '.22rem .8rem', borderRadius: '2rem', background: e.status === 'new' ? 'rgba(181,83,60,.1)' : 'rgba(74,107,60,.1)', border: `1px solid ${e.status === 'new' ? 'rgba(181,83,60,.25)' : 'rgba(74,107,60,.25)'}`, color: e.status === 'new' ? '#B5533C' : '#4A6B3C', whiteSpace: 'nowrap' }}>{e.status === 'new' ? 'New' : 'Replied'}</span>
                  <button style={{ padding: '.3rem .8rem', borderRadius: '2rem', fontSize: '.72rem', border: '1px solid #E4D3BE', background: 'transparent', color: '#7C6B60', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', whiteSpace: 'nowrap' }}>
                    {e.status === 'new' ? 'Reply' : 'View'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRODUCTS */}
        {activeTab === 'products' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '.5rem' }}>Listings</p>
                <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2.5rem', fontWeight: 400, color: '#2B2019' }}>Your <em style={{ color: '#B5533C' }}>gift listings</em></h1>
              </div>
              {!showAddForm && (
                <button
                  onClick={() => setShowAddForm(true)}
                  style={{ padding: '.75rem 1.6rem', background: '#B5533C', color: 'white', border: 'none', borderRadius: '2rem', cursor: 'pointer', fontSize: '.85rem', fontWeight: 500 }}
                >
                  + Add new product
                </button>
              )}
            </div>

            {showAddForm && (
              <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.75rem', marginBottom: '1.5rem' }}>
                <p style={{ fontSize: '.7rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', marginBottom: '1.25rem' }}>New product</p>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.5rem' }}>Product photo</label>
                  <ImageUpload
                    bucket="product-images"
                    folder="general"
                    label="Upload product photo"
                    onUploaded={(url) => setNewProduct(p => ({ ...p, images: [...p.images, url] }))}
                  />
                  {newProduct.images.length > 0 && (
                    <p style={{ fontSize: '.75rem', color: '#4A6B3C', marginTop: '.5rem' }}>✓ {newProduct.images.length} photo{newProduct.images.length > 1 ? 's' : ''} uploaded</p>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Product name</label>
                    <input
                      value={newProduct.name}
                      onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))}
                      placeholder="Hand-poured lavender candle"
                      style={{ width: '100%', padding: '.65rem 1rem', border: '1px solid #E4D3BE', borderRadius: '8px', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Price (₹)</label>
                    <input
                      value={newProduct.price}
                      onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))}
                      placeholder="480"
                      style={{ width: '100%', padding: '.65rem 1rem', border: '1px solid #E4D3BE', borderRadius: '8px', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Category</label>
                  <select
                    value={newProduct.category}
                    onChange={e => setNewProduct(p => ({ ...p, category: e.target.value }))}
                    style={{ width: '100%', padding: '.65rem 1rem', border: '1px solid #E4D3BE', borderRadius: '8px', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', background: 'white', cursor: 'pointer' }}
                  >
                    <option value="">Select a category...</option>
                    {CATEGORIES.map(c => (
                      <option key={c.value} value={c.label}>{c.icon} {c.label}</option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.5rem' }}>
                    Which feelings does this gift connect with? <span style={{ color: '#B5533C' }}>(helps buyers find it by emotion)</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
                    {EMOTIONS.map(em => {
                      const active = newProduct.emotion_tags.includes(em)
                      return (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setNewProduct(p => ({
                            ...p,
                            emotion_tags: active ? p.emotion_tags.filter(x => x !== em) : [...p.emotion_tags, em]
                          }))}
                          style={{
                            padding: '.35rem .9rem', borderRadius: '2rem', fontSize: '.78rem', textTransform: 'capitalize', cursor: 'pointer',
                            border: active ? '1px solid #B5533C' : '1px solid #E4D3BE',
                            background: active ? '#B5533C' : 'white',
                            color: active ? 'white' : '#7C6B60',
                            fontFamily: 'DM Sans, sans-serif'
                          }}
                        >
                          {em}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.5rem' }}>
                    Good for which occasions? <span style={{ color: '#B5533C' }}>(optional)</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
                    {OCCASIONS.map(o => {
                      const active = newProduct.occasion_tags.includes(o.value)
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => setNewProduct(p => ({
                            ...p,
                            occasion_tags: active ? p.occasion_tags.filter(x => x !== o.value) : [...p.occasion_tags, o.value]
                          }))}
                          style={{
                            padding: '.35rem .9rem', borderRadius: '2rem', fontSize: '.78rem', cursor: 'pointer',
                            border: active ? '1px solid #B5533C' : '1px solid #E4D3BE',
                            background: active ? '#B5533C' : 'white',
                            color: active ? 'white' : '#7C6B60',
                            fontFamily: 'DM Sans, sans-serif'
                          }}
                        >
                          {o.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.5rem' }}>
                    Who is this gift usually for? <span style={{ color: '#B5533C' }}>(optional)</span>
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
                    {RECIPIENTS.map(r => {
                      const active = newProduct.recipient_tags.includes(r.value)
                      return (
                        <button
                          key={r.value}
                          type="button"
                          onClick={() => setNewProduct(p => ({
                            ...p,
                            recipient_tags: active ? p.recipient_tags.filter(x => x !== r.value) : [...p.recipient_tags, r.value]
                          }))}
                          style={{
                            padding: '.35rem .9rem', borderRadius: '2rem', fontSize: '.78rem', cursor: 'pointer',
                            border: active ? '1px solid #B5533C' : '1px solid #E4D3BE',
                            background: active ? '#B5533C' : 'white',
                            color: active ? 'white' : '#7C6B60',
                            fontFamily: 'DM Sans, sans-serif'
                          }}
                        >
                          {r.icon} {r.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Lead time (days to make & ship)</label>
                  <input
                    type="number"
                    min="1"
                    value={newProduct.lead_time_days}
                    onChange={e => setNewProduct(p => ({ ...p, lead_time_days: e.target.value }))}
                    placeholder="5"
                    style={{ width: '140px', padding: '.65rem 1rem', border: '1px solid #E4D3BE', borderRadius: '8px', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem' }}
                  />
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.5rem' }}>Product type</label>
                  <div style={{ display: 'flex', gap: '.6rem' }}>
                    {['handmade', 'manufactured'].map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewProduct(p => ({ ...p, product_type: t }))}
                        style={{
                          padding: '.5rem 1.1rem', borderRadius: '2rem', fontSize: '.82rem', cursor: 'pointer',
                          border: newProduct.product_type === t ? '1px solid #B5533C' : '1px solid #E4D3BE',
                          background: newProduct.product_type === t ? 'rgba(181,83,60,.08)' : 'white',
                          color: newProduct.product_type === t ? '#B5533C' : '#7C6B60',
                          fontFamily: 'DM Sans, sans-serif'
                        }}
                      >
                        {t === 'handmade' ? '✋ Handmade' : '📦 Manufactured / Sourced'}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ fontSize: '13px', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Description</label>
                  <textarea
                    rows={3}
                    value={newProduct.description}
                    onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))}
                    placeholder="Made with 100% natural soy wax, hand-poured in small batches..."
                    style={{ width: '100%', padding: '.65rem 1rem', border: '1px solid #E4D3BE', borderRadius: '8px', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', resize: 'vertical' }}
                  />
                </div>

                {saveError && (
                  <div style={{ background: '#F9EAE6', border: '1px solid rgba(181,83,60,.3)', borderRadius: '10px', padding: '.8rem 1rem', marginBottom: '1rem', fontSize: '.82rem', color: '#B5533C' }}>
                    {saveError}
                  </div>
                )}
                {saveSuccess && (
                  <div style={{ background: '#EAF3E1', border: '1px solid rgba(74,107,60,.3)', borderRadius: '10px', padding: '.8rem 1rem', marginBottom: '1rem', fontSize: '.82rem', color: '#4A6B3C' }}>
                    ✓ Product saved!
                  </div>
                )}

                <div style={{ display: 'flex', gap: '.8rem' }}>
                  <button
                    onClick={() => { setShowAddForm(false); setSaveError('') }}
                    disabled={saving}
                    style={{ padding: '.6rem 1.4rem', border: '1px solid #E4D3BE', borderRadius: '2rem', background: 'white', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '.85rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveProduct}
                    disabled={saving}
                    style={{ padding: '.6rem 1.4rem', background: saving ? '#C99A54' : '#B5533C', color: 'white', border: 'none', borderRadius: '2rem', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '.85rem', fontWeight: 500 }}
                  >
                    {saving ? 'Saving...' : 'Save product'}
                  </button>
                </div>
              </div>
            )}

            <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.5rem' }}>
              {products.map((p, i) => (
                <div key={p.key} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '.9rem 0', borderBottom: i < products.length - 1 ? '1px solid #E4D3BE' : 'none' }}>
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt={p.name} style={{ width: '48px', height: '48px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: '48px', height: '48px', borderRadius: '10px', background: p.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0 }}>{p.icon}</div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                      <div style={{ fontSize: '.9rem', fontWeight: 500, color: '#2B2019' }}>{p.name}</div>
                      {p.product_type === 'manufactured' && (
                        <span style={{ fontSize: '.6rem', letterSpacing: '.06em', textTransform: 'uppercase', padding: '.15rem .55rem', borderRadius: '10px', background: '#EAF1F7', color: '#3E6E8E' }}>
                          Sourced
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '.75rem', color: '#7C6B60' }}>{p.price} · Made to order</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '.88rem', fontWeight: 500, color: '#2B2019' }}>{p.sales} sales</div>
                    <div style={{ fontSize: '.72rem', color: '#7C6B60' }}>{p.views} views</div>
                  </div>
                  <button
                    onClick={() => handleDeleteProduct(p)}
                    style={{ padding: '.4rem 1rem', border: '1px solid rgba(181,83,60,.4)', borderRadius: '2rem', background: 'transparent', color: '#B5533C', fontSize: '.78rem', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
                    Remove
                  </button>
                </div>
              ))}
              {products.length === 0 && (
                <p style={{ fontSize: '.85rem', color: '#7C6B60', padding: '.5rem 0' }}>No products yet. Click &ldquo;Add new product&rdquo; to list your first gift.</p>
              )}
            </div>
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div>
            <p style={{ fontSize: '.72rem', letterSpacing: '.18em', textTransform: 'uppercase', color: '#B5533C', marginBottom: '.5rem' }}>Settings</p>
            <h1 style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2.5rem', fontWeight: 400, color: '#2B2019', marginBottom: '2rem' }}>Edit your <em style={{ color: '#B5533C' }}>profile</em></h1>
            {!creatorProfile && (
              <p style={{ fontSize: '.85rem', color: '#7C6B60', marginBottom: '1rem' }}>Loading your profile…</p>
            )}
            <div style={{ background: 'white', border: '1px solid #E4D3BE', borderRadius: '20px', padding: '1.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Profile photo</label>
                  <ImageUpload bucket="creator-photos" folder="new-creators" label="Change your photo" onUploaded={(url) => updateProfile('photo_url', url)} />
                </div>
                <div>
                  <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Cover / shop banner</label>
                  <ImageUpload bucket="creator-photos" folder="covers" label="Change cover photo" onUploaded={(url) => updateProfile('cover_url', url)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Your name</label>
                  <input value={profileForm.name} onChange={e => updateProfile('name', e.target.value)} style={{ width: '100%', border: '1px solid #E4D3BE', borderRadius: '8px', padding: '.65rem 1rem', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', background: 'white', color: '#2B2019', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Shop name</label>
                  <input value={profileForm.shop_name} onChange={e => updateProfile('shop_name', e.target.value)} style={{ width: '100%', border: '1px solid #E4D3BE', borderRadius: '8px', padding: '.65rem 1rem', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', background: 'white', color: '#2B2019', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>City</label>
                  <input value={profileForm.city} onChange={e => updateProfile('city', e.target.value)} style={{ width: '100%', border: '1px solid #E4D3BE', borderRadius: '8px', padding: '.65rem 1rem', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', background: 'white', color: '#2B2019', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Instagram (optional)</label>
                  <input value={profileForm.instagram} onChange={e => updateProfile('instagram', e.target.value)} placeholder="https://instagram.com/yourhandle" style={{ width: '100%', border: '1px solid #E4D3BE', borderRadius: '8px', padding: '.65rem 1rem', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', background: 'white', color: '#2B2019', outline: 'none' }} />
                </div>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ fontSize: '.72rem', letterSpacing: '.1em', textTransform: 'uppercase', color: '#7C6B60', display: 'block', marginBottom: '.4rem' }}>Your story (bio)</label>
                <textarea rows={5} value={profileForm.bio} onChange={e => updateProfile('bio', e.target.value)} placeholder="Tell your story..." style={{ width: '100%', border: '1px solid #E4D3BE', borderRadius: '8px', padding: '.65rem 1rem', fontFamily: 'DM Sans, sans-serif', fontSize: '.9rem', resize: 'vertical', lineHeight: 1.6, color: '#2B2019' }} />
              </div>
              {profileError && <p style={{ fontSize: '.82rem', color: '#B5533C', marginBottom: '.8rem' }}>{profileError}</p>}
              {profileSaved && <p style={{ fontSize: '.82rem', color: '#4A6B3C', marginBottom: '.8rem' }}>✓ Profile saved.</p>}
              <button onClick={handleSaveProfile} disabled={profileSaving || !creatorProfile} style={{ padding: '.7rem 2rem', background: '#B5533C', color: 'white', border: 'none', borderRadius: '2rem', cursor: profileSaving ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '.85rem', fontWeight: 500, opacity: profileSaving ? 0.7 : 1 }}>
                {profileSaving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}