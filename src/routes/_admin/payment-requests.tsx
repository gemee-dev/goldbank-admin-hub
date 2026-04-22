import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import { getPaymentRequests, approvePaymentRequest, rejectPaymentRequest } from '@/server/payment-requests.functions'
import { useToast } from '@/routes/_admin'
import type { PaymentRequest } from '@/lib/supabase'

export const Route = createFileRoute('/_admin/payment-requests')({
  loader: async () => ({ requests: await getPaymentRequests({ data: {} }) }),
  component: PaymentRequestsPage,
})

function PaymentRequestsPage() {
  const { requests: initial } = Route.useLoaderData()
  const [requests, setRequests] = useState<PaymentRequest[]>(initial as PaymentRequest[])
  const [statusFilter, setStatusFilter] = useState('pending')
  const [loading, setLoading] = useState<string | null>(null)
  const [modal, setModal] = useState<{ action: 'approve' | 'reject'; req: PaymentRequest } | null>(null)
  const [rejectNotes, setRejectNotes] = useState('')
  const { showToast } = useToast()

  const filtered = requests.filter(r => statusFilter === 'all' || r.status === statusFilter)
  const pendingCount = requests.filter(r => r.status === 'pending').length

  const handleApprove = async (req: PaymentRequest) => {
    setLoading(req.id)
    try {
      const result = await approvePaymentRequest({ data: { id: req.id } }) as any
      setRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: 'verified' } : r))
      showToast('success', `Approved! User credited ${result?.goldAmount?.toFixed(4) || 0} g gold`)
    } catch (e: any) {
      showToast('error', e.message || 'Approval failed')
    }
    setLoading(null)
    setModal(null)
  }

  const handleReject = async (req: PaymentRequest) => {
    setLoading(req.id)
    try {
      await rejectPaymentRequest({ data: { id: req.id, notes: rejectNotes } })
      setRequests(prev => prev.map(r => r.id === req.id ? { ...r, status: 'rejected' } : r))
      showToast('info', 'Payment request rejected')
    } catch (e: any) {
      showToast('error', e.message || 'Rejection failed')
    }
    setLoading(null)
    setModal(null)
    setRejectNotes('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Payment Requests</h1>
        <p className="text-gray-500 text-sm mt-1">
          Financial control center ·{' '}
          <span className="font-semibold text-amber-600">{pendingCount} pending approval</span>
        </p>
      </div>

      {/* Alert for pending */}
      {pendingCount > 0 && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-800">{pendingCount} payment request{pendingCount > 1 ? 's' : ''} awaiting verification</p>
            <p className="text-amber-700 text-sm mt-0.5">Review and approve or reject each request. Approval will automatically credit the user's gold balance.</p>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2">
        {['pending', 'verified', 'rejected', 'all'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${statusFilter === s ? 'text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
            style={statusFilter === s ? { background: 'linear-gradient(135deg, #C89B3C, #A07828)' } : {}}
          >
            {s === 'all' ? 'All' : s}
            {s === 'pending' && pendingCount > 0 && (
              <span className="ml-1.5 bg-white/25 text-xs px-1.5 py-0.5 rounded-full">{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-400 bg-white rounded-2xl border border-gray-100">
            No {statusFilter} payment requests
          </div>
        )}
        {filtered.map(req => (
          <div key={req.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Status indicator */}
            <div className="h-1.5" style={{
              background: req.status === 'pending' ? 'linear-gradient(90deg, #F59E0B, #D97706)' :
                req.status === 'verified' ? 'linear-gradient(90deg, #10B981, #059669)' :
                  'linear-gradient(90deg, #EF4444, #DC2626)',
            }} />

            <div className="p-5">
              {/* User info */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0" style={{ background: '#C89B3C' }}>
                    {((req as any).users?.full_name || (req as any).users?.phone_number || 'U').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-[#1A1A1A]">{(req as any).users?.full_name || 'Unknown User'}</p>
                    <p className="text-xs text-gray-400">{(req as any).users?.phone_number}</p>
                  </div>
                </div>
                <span className={`badge badge-${req.status}`}>{req.status}</span>
              </div>

              {/* Details */}
              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-bold text-[#1A1A1A]">{Number(req.amount).toLocaleString()} ETB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Type</span>
                  <span className={`badge ${req.type === 'deposit' ? 'badge-approved' : 'badge-rejected'}`}>{req.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Method</span>
                  <span className="font-medium capitalize text-gray-700">{req.method.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Reference</span>
                  <span className="font-mono text-xs text-gray-700 bg-gray-100 px-2 py-0.5 rounded">{req.reference_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Submitted</span>
                  <span className="text-gray-700 text-xs">{new Date(req.created_at).toLocaleString()}</span>
                </div>
                {req.notes && (
                  <div className="bg-red-50 rounded-lg p-2 text-xs text-red-700 mt-2">
                    Note: {req.notes}
                  </div>
                )}
              </div>

              {/* Actions */}
              {req.status === 'pending' && (
                <div className="flex gap-2 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => setModal({ action: 'reject', req })}
                    disabled={loading === req.id}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 transition-colors"
                  >
                    <XCircle size={15} /> Reject
                  </button>
                  <button
                    onClick={() => setModal({ action: 'approve', req })}
                    disabled={loading === req.id}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
                    style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
                  >
                    {loading === req.id
                      ? <><span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing...</>
                      : <><CheckCircle size={15} /> Approve</>
                    }
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Approve modal */}
      {modal?.action === 'approve' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-card p-6" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                <CheckCircle size={28} className="text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-[#1A1A1A]">Approve Payment Request</h3>
              <p className="text-gray-500 text-sm mt-1">This will credit the user's gold balance</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 mb-5 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">User</span><strong>{(modal.req as any).users?.full_name || 'Unknown'}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Amount</span><strong className="text-green-700">{Number(modal.req.amount).toLocaleString()} ETB</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Method</span><span className="capitalize">{modal.req.method.replace('_', ' ')}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Reference</span><span className="font-mono text-xs">{modal.req.reference_number}</span></div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-5 text-xs text-amber-800">
              ⚠️ Gold amount will be calculated at the current market rate. This action is logged and cannot be undone.
            </div>
            <div className="flex gap-3">
              <button onClick={() => setModal(null)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={() => handleApprove(modal.req)}
                disabled={!!loading}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #16A34A, #15803D)' }}
              >
                {loading ? 'Processing...' : '✅ Approve & Credit Gold'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {modal?.action === 'reject' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-card p-6" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3">
                <XCircle size={28} className="text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-[#1A1A1A]">Reject Payment Request</h3>
              <p className="text-gray-500 text-sm mt-1">Provide a reason for rejection</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Rejection Notes (optional)</label>
              <textarea
                value={rejectNotes}
                onChange={e => setRejectNotes(e.target.value)}
                placeholder="e.g. Invalid reference number, payment not received..."
                rows={3}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setModal(null); setRejectNotes('') }} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={() => handleReject(modal.req)}
                disabled={!!loading}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-700"
              >
                {loading ? 'Processing...' : '❌ Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
