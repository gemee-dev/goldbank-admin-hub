import { createServerFn } from '@tanstack/react-start'
import { createAdminClient } from '@/lib/supabase-server'

export const getDashboardStats = createServerFn({ method: 'GET' }).handler(async () => {
  const db = createAdminClient()
  const [users, gold, pending, txVolume] = await Promise.all([
    db.from('users').select('id', { count: 'exact' }),
    db.from('users').select('gold_balance, birr_balance'),
    db.from('transactions').select('id', { count: 'exact' }).eq('status', 'pending'),
    db.from('transactions').select('amount_etb, type, created_at'),
  ])

  const totalGold = (gold.data || []).reduce((s, u) => s + Number(u.gold_balance), 0)
  const totalBirr = (gold.data || []).reduce((s, u) => s + Number(u.birr_balance), 0)
  const txData = txVolume.data || []

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const dailyVolume = txData
    .filter(t => new Date(t.created_at) >= today)
    .reduce((s, t) => s + Number(t.amount_etb), 0)

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const monthlyVolume = txData
    .filter(t => new Date(t.created_at) >= monthStart)
    .reduce((s, t) => s + Number(t.amount_etb), 0)

  return {
    totalUsers: users.count || 0,
    totalGoldGrams: totalGold,
    totalBirrBalance: totalBirr,
    pendingCount: pending.count || 0,
    dailyVolume,
    monthlyVolume,
  }
})

export const getRecentActivity = createServerFn({ method: 'GET' }).handler(async () => {
  const db = createAdminClient()
  const { data } = await db
    .from('transactions')
    .select('*, users!user_id(full_name, phone_number)')
    .order('created_at', { ascending: false })
    .limit(10)
  return data || []
})
