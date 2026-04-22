import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import { User, Lock, Shield, Bell, Database, Save } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useToast } from '@/routes/_admin'

export const Route = createFileRoute('/_admin/settings')({
  component: SettingsPage,
})

function SettingsPage() {
  const [userEmail, setUserEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { showToast } = useToast()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email || '')
    })
  }, [])

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      showToast('error', 'Passwords do not match')
      return
    }
    if (newPassword.length < 8) {
      showToast('error', 'Password must be at least 8 characters')
      return
    }
    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      showToast('success', 'Password updated successfully')
      setNewPassword('')
      setConfirmPassword('')
    } catch (e: any) {
      showToast('error', e.message || 'Failed to update password')
    }
    setLoading(false)
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your admin account and system configuration</p>
      </div>

      {/* Admin Profile */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl" style={{ background: '#F5ECD7' }}>
            <User size={18} style={{ color: '#C89B3C' }} />
          </div>
          <h2 className="text-base font-bold text-[#1A1A1A]">Admin Profile</h2>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address</label>
            <input
              type="email"
              value={userEmail}
              readOnly
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed from this panel</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Role</label>
            <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-4 py-3 bg-gray-50">
              <Shield size={16} style={{ color: '#C89B3C' }} />
              <span className="text-sm font-semibold" style={{ color: '#C89B3C' }}>Super Administrator</span>
            </div>
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl bg-blue-50">
            <Lock size={18} className="text-blue-600" />
          </div>
          <h2 className="text-base font-bold text-[#1A1A1A]">Change Password</h2>
        </div>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm"
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="gold-btn">
            <Save size={15} />
            {loading ? 'Saving...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* System Info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl bg-green-50">
            <Database size={18} className="text-green-600" />
          </div>
          <h2 className="text-base font-bold text-[#1A1A1A]">System Configuration</h2>
        </div>
        <div className="space-y-3 text-sm">
          {[
            ['Platform', 'GoldBank Admin Hub v1.0'],
            ['Database', 'Supabase PostgreSQL'],
            ['Framework', 'TanStack Start + React 19'],
            ['Deployment', 'Netlify'],
            ['Authentication', 'Supabase Auth (Email/Password)'],
            ['Security', 'Row-Level Security + Role-Based Access'],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between items-center py-2 border-b border-gray-50 last:border-0">
              <span className="text-gray-500">{label}</span>
              <span className="font-semibold text-gray-800 text-xs">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Notifications info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-xl bg-purple-50">
            <Bell size={18} className="text-purple-600" />
          </div>
          <h2 className="text-base font-bold text-[#1A1A1A]">Audit & Security</h2>
        </div>
        <div className="space-y-3">
          {[
            { icon: '✅', text: 'All admin actions are logged in the database' },
            { icon: '🔐', text: 'JWT authentication via Supabase Auth' },
            { icon: '🛡️', text: 'Role-based access control enforced' },
            { icon: '🔒', text: 'Financial logic runs server-side only' },
            { icon: '📊', text: 'Row-Level Security policies enabled on admin tables' },
          ].map(item => (
            <div key={item.text} className="flex items-center gap-3 text-sm">
              <span>{item.icon}</span>
              <span className="text-gray-700">{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
