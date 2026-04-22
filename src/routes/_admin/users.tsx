import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Search, Filter, Eye, Edit2, ShieldOff, Shield, RefreshCw } from 'lucide-react'
import { getUsers, updateUserStatus, updateUserRole, resetUserBalance } from '@/server/users.functions'
import { useToast } from '@/routes/_admin'
import type { User } from '@/lib/supabase'

export const Route = createFileRoute('/_admin/users')({
  loader: async () => ({ users: await getUsers() }),
  component: UsersPage,
})

function UsersPage() {
  const { users: initial } = Route.useLoaderData()
  const [users, setUsers] = useState<User[]>(initial as User[])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState<string | null>(null)
  const [selected, setSelected] = useState<User | null>(null)
  const [confirmModal, setConfirmModal] = useState<{ action: string; user: User } | null>(null)
  const { showToast } = useToast()

  const filtered = users.filter(u => {
    const q = search.toLowerCase()
    const matchSearch = !q || u.full_name?.toLowerCase().includes(q) || u.phone_number.includes(q) || u.account_number.includes(q)
    const matchFilter = filter === 'all' || u.kyc_status === filter || u.role === filter
    return matchSearch && matchFilter
  })

  const doAction = async (action: string, user: User) => {
    setLoading(user.id)
    try {
      if (action === 'block') {
        await updateUserStatus({ data: { id: user.id, kyc_status: 'rejected' } })
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, kyc_status: 'rejected' } : u))
        showToast('success', `${user.full_name || user.phone_number} has been blocked`)
      } else if (action === 'unblock') {
        await updateUserStatus({ data: { id: user.id, kyc_status: 'verified' } })
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, kyc_status: 'verified' } : u))
        showToast('success', `${user.full_name || user.phone_number} has been unblocked`)
      } else if (action === 'reset') {
        await resetUserBalance({ data: { id: user.id } })
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, gold_balance: 0, birr_balance: 0 } : u))
        showToast('info', `Account balance reset for ${user.full_name || user.phone_number}`)
      }
    } catch (e: any) {
      showToast('error', e.message || 'Action failed')
    }
    setLoading(null)
    setConfirmModal(null)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A1A]">User Management</h1>
          <p className="text-gray-500 text-sm mt-1">{users.length} total registered users</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, phone, account..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-gray-400" />
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
          >
            <option value="all">All Users</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending KYC</option>
            <option value="rejected">Blocked</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['User', 'Phone', 'Account #', 'Role', 'Gold Balance', 'Birr Balance', 'KYC Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-10 text-gray-400">No users found</td></tr>
              )}
              {filtered.map(user => (
                <tr key={user.id} className="table-row">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0" style={{ background: '#C89B3C' }}>
                        {(user.full_name || user.phone_number).slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-[#1A1A1A]">{user.full_name || '—'}</p>
                        <p className="text-xs text-gray-400">{user.id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-700 font-mono text-xs">{user.phone_number}</td>
                  <td className="px-5 py-4 font-mono text-xs text-gray-600">{user.account_number}</td>
                  <td className="px-5 py-4"><span className={`badge badge-${user.role}`}>{user.role}</span></td>
                  <td className="px-5 py-4 font-mono text-sm font-semibold">{Number(user.gold_balance).toFixed(4)} g</td>
                  <td className="px-5 py-4 font-mono text-sm">{Number(user.birr_balance).toLocaleString()} ETB</td>
                  <td className="px-5 py-4"><span className={`badge badge-${user.kyc_status}`}>{user.kyc_status}</span></td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setSelected(user)} title="View" className="p-1.5 rounded hover:bg-gray-100 text-gray-500">
                        <Eye size={15} />
                      </button>
                      {user.kyc_status === 'rejected' ? (
                        <button
                          onClick={() => setConfirmModal({ action: 'unblock', user })}
                          title="Unblock"
                          className="p-1.5 rounded hover:bg-green-50 text-green-600"
                          disabled={loading === user.id}
                        >
                          <Shield size={15} />
                        </button>
                      ) : (
                        <button
                          onClick={() => setConfirmModal({ action: 'block', user })}
                          title="Block"
                          className="p-1.5 rounded hover:bg-red-50 text-red-500"
                          disabled={loading === user.id}
                        >
                          <ShieldOff size={15} />
                        </button>
                      )}
                      <button
                        onClick={() => setConfirmModal({ action: 'reset', user })}
                        title="Reset Balance"
                        className="p-1.5 rounded hover:bg-amber-50 text-amber-500"
                        disabled={loading === user.id}
                      >
                        <RefreshCw size={15} className={loading === user.id ? 'animate-spin' : ''} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-card p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-[#1A1A1A]">User Profile</h2>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-xl">×</button>
            </div>
            <div className="space-y-3 text-sm">
              {[
                ['Full Name', selected.full_name || '—'],
                ['Phone Number', selected.phone_number],
                ['Account Number', selected.account_number],
                ['Role', selected.role],
                ['Gold Balance', `${Number(selected.gold_balance).toFixed(6)} g`],
                ['Birr Balance', `${Number(selected.birr_balance).toLocaleString()} ETB`],
                ['KYC Status', selected.kyc_status],
                ['Member Since', new Date(selected.created_at).toLocaleDateString()],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500 font-medium">{label}</span>
                  <span className="font-semibold text-[#1A1A1A]">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="modal-overlay" onClick={() => setConfirmModal(null)}>
          <div className="modal-card p-6" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: confirmModal.action === 'reset' ? '#FEF3C7' : confirmModal.action === 'block' ? '#FEE2E2' : '#D1FAE5' }}>
                <span className="text-2xl">{confirmModal.action === 'reset' ? '⚠️' : confirmModal.action === 'block' ? '🔒' : '🔓'}</span>
              </div>
              <h3 className="text-lg font-bold text-[#1A1A1A]">Confirm Action</h3>
              <p className="text-gray-500 text-sm mt-1">
                {confirmModal.action === 'block' && `Block ${confirmModal.user.full_name || confirmModal.user.phone_number}? They will lose access.`}
                {confirmModal.action === 'unblock' && `Unblock ${confirmModal.user.full_name || confirmModal.user.phone_number}?`}
                {confirmModal.action === 'reset' && `Reset balance for ${confirmModal.user.full_name || confirmModal.user.phone_number}? This sets gold and birr balance to 0.`}
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setConfirmModal(null)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={() => doAction(confirmModal.action, confirmModal.user)}
                disabled={!!loading}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: confirmModal.action === 'block' ? '#DC2626' : confirmModal.action === 'reset' ? '#D97706' : '#16A34A' }}
              >
                {loading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
