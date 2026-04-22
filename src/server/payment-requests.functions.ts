import { createServerFn } from '@tanstack/react-start'
import { createAdminClient } from '@/lib/supabase-server'

export const getPaymentRequests = createServerFn({ method: 'GET' })
  .inputValidator((data: { status?: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    let query = db
      .from('payment_requests')
      .select('*, users!user_id(full_name, phone_number)')
      .order('created_at', { ascending: false })

    if (data.status) query = query.eq('status', data.status)

    const { data: rows, error } = await query
    if (error) throw new Error(error.message)
    return rows || []
  })

export const approvePaymentRequest = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()

    const { data: req, error: reqErr } = await db
      .from('payment_requests')
      .select('*')
      .eq('id', data.id)
      .single()
    if (reqErr) throw new Error(reqErr.message)

    const { data: priceRow } = await db
      .from('gold_prices')
      .select('price_per_gram')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    const goldPrice = priceRow?.price_per_gram || 10000
    const goldAmount = Number(req.amount) / Number(goldPrice)

    const { error: updErr } = await db
      .from('payment_requests')
      .update({
        status: 'verified',
        verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.id)
    if (updErr) throw new Error(updErr.message)

    const { data: user } = await db.from('users').select('gold_balance, birr_balance').eq('id', req.user_id).single()
    if (user) {
      if (req.type === 'deposit') {
        await db.from('users').update({
          gold_balance: Number(user.gold_balance) + goldAmount,
          updated_at: new Date().toISOString(),
        }).eq('id', req.user_id)
      } else {
        await db.from('users').update({
          gold_balance: Math.max(0, Number(user.gold_balance) - goldAmount),
          updated_at: new Date().toISOString(),
        }).eq('id', req.user_id)
      }
    }

    await db.from('transactions').insert({
      user_id: req.user_id,
      type: req.type,
      amount_etb: req.amount,
      gold_amount: goldAmount,
      payment_method: req.method,
      status: 'approved',
      reference_number: req.reference_number,
      description: `Payment request ${req.id} approved`,
      approved_at: new Date().toISOString(),
    })

    return { success: true, goldAmount }
  })

export const rejectPaymentRequest = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string; notes?: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    const { error } = await db
      .from('payment_requests')
      .update({
        status: 'rejected',
        notes: data.notes || '',
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.id)
    if (error) throw new Error(error.message)
    return { success: true }
  })
