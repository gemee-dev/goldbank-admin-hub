import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Filter, CheckCircle, XCircle } from 'lucide-react'
import { getTransactions, approveTransaction, rejectTransaction } from '@/server/transactions.functions'
import { useToast } from '@/routes/_admin'
import type { Transaction } from '@/lib/supabase'

export const Route = createFileRoute('/_admin/transactions')({
  loader: async () => ({ transactions: await getTransactions({ data: {} }) }),
  component: TransactionsPage,
})

function TransactionsPage() {
  const { transactions: initial } = Route.useLoaderData()
  const [txs, setTxs] = useState<Transaction[]>(initial as Transaction[])
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [loading, setLoading] = useState<string | null>(null)
  const [confirmModal, setConfirmModal] = useState<{ action: 'approve' | 'reject'; tx: Transaction } | null>(null)
  const { showToast } = useToast()

  const filtered = txs.filter(t => {
    const matchStatus = statusFilter === 'all' || t.status === statusFilter
    const matchType = typeFilter === 'all' || t.type === typeFilter
    return matchStatus && matchType
  })

  const doAction = async (action: 'approve' | 'reject', tx: Transaction) => {
    setLoading(tx.id)
    try {
      if (action === 'approve') {
        await approveTransaction({ data: { id: tx.id } })
        setTxs(prev => prev.map(t => t.id === tx.id ? { ...t, status: 'approved' } : t))
        showToast('success', 'Transaction approved and user balance updated')
      } else {
        await rejectTransaction({ data: { id: tx.id } })
        setTxs(prev => prev.map(t => t.id === tx.id ? { ...t, status: 'rejected' } : t))
        showToast('info', 'Transaction rejected')
      }
    } catch (e: any) {
      showToast('error', e.message || 'Action failed')
    }
    setLoading(null)
    setConfirmModal(null)
  }

  const pendingCount = txs.filter(t => t.status === 'pending').length

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Transactions</h1>
        <p className="text-gray-500 text-sm mt-1">{txs.length} total · <span className="text-amber-600 font-medium">{pendingCount} pending</span></p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-gray-400" />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <option value="all">All Types</option>
            <option value="deposit">Deposit</option>
            <option value="withdraw">Withdraw</option>
            <option value="convert">Convert</option>
            <option value="transfer">Transfer</option>
          </select>
        </div>
        <div className="ml-auto text-sm text-gray-500 flex items-center">{filtered.length} results</div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['User', 'Type', 'Amount (ETB)', 'Gold (g)', 'Method', 'Reference', 'Status', 'Date', 'Actions'].map(h => (
                  <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center py-10 text-gray-400">No transactions found</td></tr>
              )}
              {filtered.map(tx => (
                <tr key={tx.id} className="table-row">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#1A1A1A] text-xs">{(tx as any).users?.full_name || 'Unknown'}</p>
                    <p className="text-xs text-gray-400">{(tx as any).users?.phone_number}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`badge ${tx.type === 'deposit' ? 'badge-approved' : tx.type === 'withdraw' ? 'badge-rejected' : 'badge-user'}`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-mono font-semibold">{Number(tx.amount_etb).toLocaleString()}</td>
                  <td className="px-5 py-4 font-mono text-xs">{Number(tx.gold_amount).toFixed(6)}</td>
                  <td className="px-5 py-4 text-gray-600 capitalize text-xs">{tx.payment_method?.replace('_', ' ') || '—'}</td>
                  <td className="px-5 py-4 font-mono text-xs text-gray-500">{tx.reference_number || '—'}</td>
                  <td className="px-5 py-4"><span className={`badge badge-${tx.status}`}>{tx.status}</span></td>
                  <td className="px-5 py-4 text-gray-500 text-xs whitespace-nowrap">{new Date(tx.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-4">
                    {tx.status === 'pending' && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => setConfirmModal({ action: 'approve', tx })}
                          disabled={loading === tx.id}
                          className="p-1.5 rounded hover:bg-green-50 text-green-600" title="Approve"
                        >
                          <CheckCircle size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmModal({ action: 'reject', tx })}
                          disabled={loading === tx.id}
                          className="p-1.5 rounded hover:bg-red-50 text-red-500" title="Reject"
                        >
                          <XCircle size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="modal-overlay" onClick={() => setConfirmModal(null)}>
          <div className="modal-card p-6" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: confirmModal.action === 'approve' ? '#D1FAE5' : '#FEE2E2' }}>
                <span className="text-3xl">{confirmModal.action === 'approve' ? '✅' : '❌'}</span>
              </div>
              <h3 className="text-lg font-bold text-[#1A1A1A]">{confirmModal.action === 'approve' ? 'Approve Transaction' : 'Reject Transaction'}</h3>
              <div className="mt-3 bg-gray-50 rounded-xl p-3 text-xs text-left space-y-1">
                <p><span className="text-gray-500">User:</span> <strong>{(confirmModal.tx as any).users?.full_name || 'Unknown'}</strong></p>
                <p><span className="text-gray-500">Amount:</span> <strong>{Number(confirmModal.tx.amount_etb).toLocaleString()} ETB</strong></p>
                <p><span className="text-gray-500">Gold:</span> <strong>{Number(confirmModal.tx.gold_amount).toFixed(6)} g</strong></p>
                <p><span className="text-gray-500">Type:</span> <strong className="capitalize">{confirmModal.tx.type}</strong></p>
              </div>
              {confirmModal.action === 'approve' && (
                <p className="text-amber-700 text-xs mt-2 bg-amber-50 p-2 rounded-lg">⚠️ This will update the user's gold balance</p>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setConfirmModal(null)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={() => doAction(confirmModal.action, confirmModal.tx)}
                disabled={!!loading}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white"
                style={{ background: confirmModal.action === 'approve' ? '#16A34A' : '#DC2626' }}
              >
                {loading ? 'Processing...' : confirmModal.action === 'approve' ? 'Approve & Credit' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
