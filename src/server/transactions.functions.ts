import { createServerFn } from '@tanstack/react-start'
import { createAdminClient } from '@/lib/supabase-server'

export const getTransactions = createServerFn({ method: 'GET' })
  .inputValidator((data: { status?: string; type?: string; limit?: number }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    let query = db
      .from('transactions')
      .select('*, users!user_id(full_name, phone_number)')
      .order('created_at', { ascending: false })
      .limit(data.limit || 100)

    if (data.status) query = query.eq('status', data.status)
    if (data.type) query = query.eq('type', data.type)

    const { data: rows, error } = await query
    if (error) throw new Error(error.message)
    return rows || []
  })

export const approveTransaction = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string; adminUserId?: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()

    const { data: tx, error: txErr } = await db
      .from('transactions')
      .select('*')
      .eq('id', data.id)
      .single()
    if (txErr) throw new Error(txErr.message)

    const { error: upErr } = await db
      .from('transactions')
      .update({
        status: 'approved',
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.id)
    if (upErr) throw new Error(upErr.message)

    if (tx.type === 'deposit') {
      const { data: user } = await db.from('users').select('gold_balance').eq('id', tx.user_id).single()
      if (user) {
        await db.from('users').update({
          gold_balance: Number(user.gold_balance) + Number(tx.gold_amount),
          updated_at: new Date().toISOString(),
        }).eq('id', tx.user_id)
      }
    } else if (tx.type === 'withdraw') {
      const { data: user } = await db.from('users').select('gold_balance').eq('id', tx.user_id).single()
      if (user) {
        await db.from('users').update({
          gold_balance: Math.max(0, Number(user.gold_balance) - Number(tx.gold_amount)),
          updated_at: new Date().toISOString(),
        }).eq('id', tx.user_id)
      }
    }

    return { success: true }
  })

export const rejectTransaction = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    const { error } = await db
      .from('transactions')
      .update({ status: 'rejected', updated_at: new Date().toISOString() })
      .eq('id', data.id)
    if (error) throw new Error(error.message)
    return { success: true }
  })
