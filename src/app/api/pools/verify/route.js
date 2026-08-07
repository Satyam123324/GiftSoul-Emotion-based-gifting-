import crypto from 'crypto'
import { supabaseAdmin } from '../../../lib/supabaseAdmin'

// POST /api/pools/verify -> confirm a contribution payment
export async function POST(request) {
  try {
    const body = await request.json()
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, contributionId, poolId } = body

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !contributionId) {
      return Response.json({ error: 'Missing payment verification fields' }, { status: 400 })
    }
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return Response.json({ error: 'Payments are not configured yet.' }, { status: 500 })
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (expectedSignature !== razorpay_signature) {
      await supabaseAdmin
        .from('pool_contributions')
        .update({ status: 'failed' })
        .eq('id', contributionId)
        .eq('razorpay_order_id', razorpay_order_id)

      return Response.json({ success: false, error: 'Payment signature verification failed' }, { status: 400 })
    }

    const { error: updateError } = await supabaseAdmin
      .from('pool_contributions')
      .update({
        status: 'paid',
        razorpay_payment_id,
        paid_at: new Date().toISOString(),
      })
      .eq('id', contributionId)
      .eq('razorpay_order_id', razorpay_order_id)

    if (updateError) throw updateError

    // If this contribution completes the pool, mark it funded and turn it into
    // a real order the creator can fulfil.
    let funded = false
    if (poolId) {
      const { data: pool } = await supabaseAdmin
        .from('gift_pools')
        .select('product_id, creator_id, organiser_name, organiser_email, recipient_name, message, target_amount, status')
        .eq('id', poolId)
        .single()

      const { data: paidContribs } = await supabaseAdmin
        .from('pool_contributions')
        .select('amount')
        .eq('pool_id', poolId)
        .eq('status', 'paid')

      const raised = (paidContribs || []).reduce((s, c) => s + c.amount, 0)

      if (pool && raised >= pool.target_amount && pool.status === 'open') {
        // Flip open -> funded conditionally, so if two payments land at once,
        // only the one that actually wins the update creates the order.
        const { data: flipped } = await supabaseAdmin
          .from('gift_pools')
          .update({ status: 'funded' })
          .eq('id', poolId)
          .eq('status', 'open')
          .select('id')

        if (flipped && flipped.length > 0) {
          funded = true

          const note = `Group gift${pool.recipient_name ? ` for ${pool.recipient_name}` : ''}` +
            `${pool.message ? ` — ${pool.message}` : ''}`

          // Record the collected pool as a paid order for the creator's dashboard.
          await supabaseAdmin
            .from('orders')
            .insert([{
              product_id: pool.product_id,
              creator_id: pool.creator_id,
              buyer_name: pool.organiser_name,
              buyer_email: pool.organiser_email,
              quantity: 1,
              personalisation_note: note,
              amount: pool.target_amount,
              currency: 'INR',
              status: 'paid',
              paid_at: new Date().toISOString(),
            }])
        }
      }
    }

    return Response.json({ success: true, funded })
  } catch (error) {
    return Response.json({ error: error.message || 'Could not verify payment' }, { status: 500 })
  }
}
