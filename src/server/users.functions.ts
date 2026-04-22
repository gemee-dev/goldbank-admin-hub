import { createServerFn } from '@tanstack/react-start'
import { createAdminClient } from '@/lib/supabase-server'

export const getUsers = createServerFn({ method: 'GET' }).handler(async () => {
  const db = createAdminClient()
  const { data, error } = await db
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data || []
})

export const updateUserStatus = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string; kyc_status: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    const { error } = await db
      .from('users')
      .update({ kyc_status: data.kyc_status, updated_at: new Date().toISOString() })
      .eq('id', data.id)
    if (error) throw new Error(error.message)
    return { success: true }
  })

export const updateUserRole = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string; role: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    const { error } = await db
      .from('users')
      .update({ role: data.role, updated_at: new Date().toISOString() })
      .eq('id', data.id)
    if (error) throw new Error(error.message)
    return { success: true }
  })

export const resetUserBalance = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const db = createAdminClient()
    const { error } = await db
      .from('users')
      .update({ gold_balance: 0, birr_balance: 0, updated_at: new Date().toISOString() })
      .eq('id', data.id)
    if (error) throw new Error(error.message)
    return { success: true }
  })
