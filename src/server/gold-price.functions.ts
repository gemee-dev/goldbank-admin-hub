import { createServerFn } from '@tanstack/react-start'
import { createAdminClient } from '@/lib/supabase-server'

export const getCurrentGoldPrice = createServerFn({ method: 'GET' }).handler(async () => {
  const db = createAdminClient()
  const { data } = await db
    .from('gold_prices')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()
  return data || null
})

export const getGoldPriceHistory = createServerFn({ method: 'GET' }).handler(async () => {
  const db = createAdminClient()
  const { data } = await db
    .from('gold_prices')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30)
  return data || []
})

export const updateGoldPrice = createServerFn({ method: 'POST' })
  .inputValidator((data: { price: number }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    const { error } = await db.from('gold_prices').insert({
      price_per_gram: data.price,
      updated_at: new Date().toISOString(),
    })
    if (error) throw new Error(error.message)
    return { success: true }
  })

export const getAnalyticsData = createServerFn({ method: 'GET' }).handler(async () => {
  const db = createAdminClient()
  const [txData, userData] = await Promise.all([
    db.from('transactions').select('type, amount_etb, gold_amount, created_at, status').order('created_at'),
    db.from('users').select('created_at').order('created_at'),
  ])

  return {
    transactions: txData.data || [],
    users: userData.data || [],
  }
})
