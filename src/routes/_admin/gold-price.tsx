import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { TrendingUp, Edit3, Clock } from 'lucide-react'
import { getCurrentGoldPrice, getGoldPriceHistory, updateGoldPrice } from '@/server/gold-price.functions'
import { useToast } from '@/routes/_admin'
import type { GoldPrice } from '@/lib/supabase'

export const Route = createFileRoute('/_admin/gold-price')({
  loader: async () => {
    const [current, history] = await Promise.all([getCurrentGoldPrice(), getGoldPriceHistory()])
    return { current, history }
  },
  component: GoldPricePage,
})

function GoldPricePage() {
  const { current: initial, history: initialHistory } = Route.useLoaderData()
  const [current, setCurrent] = useState<GoldPrice | null>(initial as GoldPrice | null)
  const [history, setHistory] = useState<GoldPrice[]>(initialHistory as GoldPrice[])
  const [newPrice, setNewPrice] = useState('')
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const { showToast } = useToast()

  const handleUpdate = async () => {
    const price = parseFloat(newPrice)
    if (isNaN(price) || price <= 0) {
      showToast('error', 'Please enter a valid price')
      return
    }
    setLoading(true)
    try {
      await updateGoldPrice({ data: { price } })
      const newEntry = {
        id: Math.random().toString(),
        price_per_gram: price,
        updated_by: null,
        updated_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      }
      setCurrent(newEntry)
      setHistory(prev => [newEntry, ...prev])
      setNewPrice('')
      setShowModal(false)
      showToast('success', `Gold price updated to ${price.toLocaleString()} ETB/g`)
    } catch (e: any) {
      showToast('error', e.message || 'Failed to update price')
    }
    setLoading(false)
  }

  const priceChange = history.length >= 2
    ? Number(history[0]?.price_per_gram) - Number(history[1]?.price_per_gram)
    : 0

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Gold Price Management</h1>
        <p className="text-gray-500 text-sm mt-1">Control the ETB/gram conversion rate</p>
      </div>

      {/* Current Price Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-gray-500 mb-1">Current Gold Price</p>
            <div className="flex items-baseline gap-3">
              <span className="text-5xl font-bold" style={{ color: '#C89B3C' }}>
                {current ? Number(current.price_per_gram).toLocaleString() : '—'}
              </span>
              <span className="text-xl text-gray-500 font-medium">ETB/gram</span>
            </div>
            {priceChange !== 0 && (
              <div className={`flex items-center gap-1 mt-2 text-sm font-medium ${priceChange > 0 ? 'text-green-600' : 'text-red-500'}`}>
                <TrendingUp size={14} />
                {priceChange > 0 ? '+' : ''}{priceChange.toLocaleString()} ETB from previous
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400 flex items-center gap-1 justify-end mb-3">
              <Clock size={12} />
              {current ? new Date(current.updated_at).toLocaleString() : 'Never updated'}
            </p>
            <button onClick={() => setShowModal(true)} className="gold-btn">
              <Edit3 size={15} /> Update Price
            </button>
          </div>
        </div>
      </div>

      {/* Quick Update */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Quick Update</h2>
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-xs">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm font-medium">ETB</span>
            <input
              type="number"
              value={newPrice}
              onChange={e => setNewPrice(e.target.value)}
              placeholder="e.g. 10500"
              className="w-full pl-14 pr-4 py-3 border border-gray-200 rounded-xl text-sm font-mono"
              min="0"
              step="100"
            />
          </div>
          <button
            onClick={handleUpdate}
            disabled={loading || !newPrice}
            className="gold-btn"
          >
            {loading ? 'Updating...' : 'Set Price'}
          </button>
        </div>
        {newPrice && !isNaN(parseFloat(newPrice)) && (
          <p className="text-xs text-gray-500 mt-2">
            Example: 1,000 ETB → {(1000 / parseFloat(newPrice)).toFixed(6)} g gold
          </p>
        )}
      </div>

      {/* Price History */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-bold text-[#1A1A1A]">Price History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">#</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Price (ETB/g)</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Change</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Updated At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {history.length === 0 && (
                <tr><td colSpan={4} className="text-center py-8 text-gray-400">No price history</td></tr>
              )}
              {history.map((p, i) => {
                const prev = history[i + 1]
                const change = prev ? Number(p.price_per_gram) - Number(prev.price_per_gram) : 0
                return (
                  <tr key={p.id} className="table-row">
                    <td className="px-6 py-3.5 text-gray-400 text-xs">{i + 1}</td>
                    <td className="px-6 py-3.5 font-mono font-bold" style={{ color: i === 0 ? '#C89B3C' : '#1A1A1A' }}>
                      {Number(p.price_per_gram).toLocaleString()}
                      {i === 0 && <span className="ml-2 badge badge-approved text-xs">Current</span>}
                    </td>
                    <td className="px-6 py-3.5">
                      {change !== 0 && (
                        <span className={`text-sm font-medium ${change > 0 ? 'text-green-600' : 'text-red-500'}`}>
                          {change > 0 ? '+' : ''}{change.toLocaleString()}
                        </span>
                      )}
                      {change === 0 && i > 0 && <span className="text-gray-400 text-xs">—</span>}
                      {i === history.length - 1 && <span className="text-gray-400 text-xs">Initial</span>}
                    </td>
                    <td className="px-6 py-3.5 text-gray-500 text-xs">{new Date(p.updated_at).toLocaleString()}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Update Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card p-6" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-5">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 text-3xl" style={{ background: '#F5ECD7' }}>🪙</div>
              <h3 className="text-lg font-bold text-[#1A1A1A]">Update Gold Price</h3>
              <p className="text-gray-500 text-sm mt-1">Current: {current ? Number(current.price_per_gram).toLocaleString() : '—'} ETB/g</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">New Price (ETB per gram)</label>
              <input
                type="number"
                value={newPrice}
                onChange={e => setNewPrice(e.target.value)}
                placeholder="Enter new price"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-mono text-center text-lg font-bold"
                autoFocus
              />
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-xs text-amber-800">
              ⚠️ This change affects all future gold conversions immediately
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-600">Cancel</button>
              <button onClick={handleUpdate} disabled={loading || !newPrice} className="flex-1 gold-btn justify-center">
                {loading ? 'Updating...' : 'Update Price'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
