import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import { Users, Coins, DollarSign, Clock, TrendingUp, Activity } from 'lucide-react'
import { getDashboardStats, getRecentActivity } from '@/server/dashboard.functions'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler)

export const Route = createFileRoute('/_admin/dashboard')({
  loader: async () => {
    const [stats, activity] = await Promise.all([getDashboardStats(), getRecentActivity()])
    return { stats, activity }
  },
  component: DashboardPage,
})

function fmt(n: number, decimals = 2) {
  return n.toLocaleString('en-ET', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${status}`}>{status}</span>
}

function DashboardPage() {
  const { stats, activity } = Route.useLoaderData()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const txByMonth = Array(12).fill(0)
  const depositsByMonth = Array(12).fill(0)
  const withdrawsByMonth = Array(12).fill(0)

  activity.forEach((tx: any) => {
    const m = new Date(tx.created_at).getMonth()
    txByMonth[m] += Number(tx.amount_etb)
    if (tx.type === 'deposit') depositsByMonth[m] += Number(tx.amount_etb)
    if (tx.type === 'withdraw') withdrawsByMonth[m] += Number(tx.amount_etb)
  })

  const GOLD = '#C89B3C'

  const statCards = [
    {
      label: 'Total Users', value: stats.totalUsers.toLocaleString(),
      icon: Users, bg: '#EFF6FF', iconColor: '#2563EB', change: 'Registered accounts',
    },
    {
      label: 'Total Gold Holdings', value: `${fmt(stats.totalGoldGrams, 4)} g`,
      icon: Coins, bg: '#FFF7ED', iconColor: GOLD, change: 'Across all accounts',
    },
    {
      label: 'System Balance', value: `${fmt(stats.totalBirrBalance, 0)} ETB`,
      icon: DollarSign, bg: '#F0FDF4', iconColor: '#16A34A', change: 'Total user balances',
    },
    {
      label: 'Pending Items', value: stats.pendingCount.toLocaleString(),
      icon: Clock, bg: '#FEF3C7', iconColor: '#D97706', change: 'Require your action',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back. Here's what's happening today.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map(card => (
          <div key={card.label} className="stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</p>
                <p className="text-2xl font-bold text-[#1A1A1A] mt-1">{card.value}</p>
                <p className="text-xs text-gray-400 mt-1">{card.change}</p>
              </div>
              <div className="p-2.5 rounded-xl" style={{ background: card.bg }}>
                <card.icon size={20} style={{ color: card.iconColor }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Volume summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="stat-card">
          <div className="flex items-center gap-3 mb-1">
            <Activity size={16} style={{ color: GOLD }} />
            <p className="text-sm font-semibold text-gray-600">Daily Volume</p>
          </div>
          <p className="text-3xl font-bold text-[#1A1A1A]">{fmt(stats.dailyVolume, 0)} <span className="text-lg font-normal text-gray-400">ETB</span></p>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3 mb-1">
            <TrendingUp size={16} style={{ color: '#16A34A' }} />
            <p className="text-sm font-semibold text-gray-600">Monthly Volume</p>
          </div>
          <p className="text-3xl font-bold text-[#1A1A1A]">{fmt(stats.monthlyVolume, 0)} <span className="text-lg font-normal text-gray-400">ETB</span></p>
        </div>
      </div>

      {/* Charts */}
      {mounted && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Transaction Volume by Month</h2>
            <Bar
              data={{
                labels: months,
                datasets: [{
                  label: 'Volume (ETB)',
                  data: txByMonth,
                  backgroundColor: 'rgba(200, 155, 60, 0.75)',
                  borderRadius: 6,
                }],
              }}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } },
              }}
            />
          </div>

          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Deposits vs Withdrawals</h2>
            <Bar
              data={{
                labels: months,
                datasets: [
                  { label: 'Deposits', data: depositsByMonth, backgroundColor: 'rgba(22, 163, 74, 0.7)', borderRadius: 4 },
                  { label: 'Withdrawals', data: withdrawsByMonth, backgroundColor: 'rgba(239, 68, 68, 0.7)', borderRadius: 4 },
                ],
              }}
              options={{
                responsive: true,
                plugins: { legend: { position: 'top' } },
                scales: { y: { beginAtZero: true } },
              }}
            />
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-base font-bold text-[#1A1A1A]">Recent Transactions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">User</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Type</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Amount (ETB)</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Gold (g)</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {activity.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">No recent activity</td></tr>
              )}
              {activity.map((tx: any) => (
                <tr key={tx.id} className="table-row">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-[#1A1A1A]">{tx.users?.full_name || 'Unknown'}</p>
                    <p className="text-xs text-gray-400">{tx.users?.phone_number}</p>
                  </td>
                  <td className="px-6 py-3.5 capitalize font-medium text-gray-700">{tx.type}</td>
                  <td className="px-6 py-3.5 font-mono">{fmt(tx.amount_etb)}</td>
                  <td className="px-6 py-3.5 font-mono">{fmt(tx.gold_amount, 6)}</td>
                  <td className="px-6 py-3.5"><StatusBadge status={tx.status} /></td>
                  <td className="px-6 py-3.5 text-gray-500 text-xs">{new Date(tx.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
