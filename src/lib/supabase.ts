import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://aqgphxtbewkezvdkepsi.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_n213LUm_-nKQTrUe1C3n3w_tXhpRAcz'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export interface User {
  id: string
  phone_number: string
  full_name: string | null
  role: 'user' | 'admin' | 'support'
  gold_balance: number
  birr_balance: number
  kyc_status: 'pending' | 'verified' | 'rejected'
  account_number: string
  created_at: string
  updated_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: 'deposit' | 'withdraw' | 'convert' | 'transfer'
  amount_etb: number
  gold_amount: number
  payment_method: 'telebirr' | 'mobile_bank' | null
  status: 'pending' | 'approved' | 'rejected' | 'completed'
  reference_number: string | null
  description: string | null
  approved_by: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
  users?: { full_name: string | null; phone_number: string }
}

export interface PaymentRequest {
  id: string
  user_id: string
  amount: number
  method: 'telebirr' | 'mobile_bank'
  reference_number: string
  type: 'deposit' | 'withdraw'
  status: 'pending' | 'verified' | 'rejected'
  notes: string | null
  verified_by: string | null
  verified_at: string | null
  created_at: string
  updated_at: string
  users?: { full_name: string | null; phone_number: string }
}

export interface GoldPrice {
  id: string
  price_per_gram: number
  updated_by: string | null
  updated_at: string
  created_at: string
}
