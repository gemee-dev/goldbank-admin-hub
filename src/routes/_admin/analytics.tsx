import { createFileRoute } from '@tanstack/react-router'
import { useState, useEffect } from 'react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import { getAnalyticsData } from '@/server/gold-price.functions'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend, Filler)

export const Route = createFileRoute('/_admin/analytics')({
  loader: async () => ({ analytics: await getAnalyticsData() }),
  component: AnalyticsPage,
})

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function AnalyticsPage() {
  const { analytics } = Route.useLoaderData()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const txs = analytics.transactions as any[]
  const users = analytics.users as any[]

  // User growth by month
  const usersByMonth = Array(12).fill(0)
  users.forEach(u => { usersByMonth[new Date(u.created_at).getMonth()]++ })
  const userGrowth = usersByMonth.map((v, i) => usersByMonth.slice(0, i + 1).reduce((a, b) => a + b, 0))

  // Transactions by month
  const txByMonth = Array(12).fill(0)
  const depositsByMonth = Array(12).fill(0)
  const withdrawsByMonth = Array(12).fill(0)
  let totalDeposits = 0, totalWithdrawals = 0

  txs.forEach(t => {
    const m = new Date(t.created_at).getMonth()
    txByMonth[m] += Number(t.amount_etb)
    if (t.type === 'deposit') { depositsByMonth[m] += Number(t.amount_etb); totalDeposits += Number(t.amount_etb) }
    if (t.type === 'withdraw') { withdrawsByMonth[m] += Number(t.amount_etb); totalWithdrawals += Number(t.amount_etb) }
  })

  // Status breakdown
  const statusCounts = txs.reduce((acc: any, t: any) => {
    acc[t.status] = (acc[t.status] || 0) + 1
    return acc
  }, {})

  const GOLD = '#C89B3C'

  const summaryCards = [
    { label: 'Total Transactions', value: txs.length.toLocaleString(), color: '#2563EB' },
    { label: 'Total Deposits', value: `${totalDeposits.toLocaleString()} ETB`, color: '#16A34A' },
    { label: 'Total Withdrawals', value: `${totalWithdrawals.toLocaleString()} ETB`, color: '#DC2626' },
    { label: 'Net Flow', value: `${(totalDeposits - totalWithdrawals).toLocaleString()} ETB`, color: GOLD },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A1A]">Analytics</h1>
        <p className="text-gray-500 text-sm mt-1">Platform-wide financial insights</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map(card => (
          <div key={card.label} className="stat-card">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{card.label}</p>
            <p className="text-xl font-bold mt-1" style={{ color: card.color }}>{card.value}</p>
          </div>
        ))}
      </div>

      {mounted && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* User Growth */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Cumulative User Growth</h2>
            <Line
              data={{
                labels: MONTHS,
                datasets: [{
                  label: 'Total Users',
                  data: userGrowth,
                  borderColor: GOLD,
                  backgroundColor: 'rgba(200, 155, 60, 0.08)',
                  fill: true,
                  tension: 0.4,
                  pointBackgroundColor: GOLD,
                  pointRadius: 4,
                }],
              }}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } },
              }}
            />
          </div>

          {/* Transaction Volume */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Monthly Transaction Volume (ETB)</h2>
            <Bar
              data={{
                labels: MONTHS,
                datasets: [{
                  label: 'Volume',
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

          {/* Deposits vs Withdrawals */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Deposits vs Withdrawals</h2>
            <Bar
              data={{
                labels: MONTHS,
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

          {/* Status Distribution */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-base font-bold text-[#1A1A1A] mb-4">Transaction Status Distribution</h2>
            {Object.keys(statusCounts).length > 0 ? (
              <div className="max-w-xs mx-auto">
                <Doughnut
                  data={{
                    labels: Object.keys(statusCounts).map(s => s.charAt(0).toUpperCase() + s.slice(1)),
                    datasets: [{
                      data: Object.values(statusCounts),
                      backgroundColor: [
                        'rgba(200, 155, 60, 0.8)',
                        'rgba(22, 163, 74, 0.8)',
                        'rgba(239, 68, 68, 0.8)',
                        'rgba(37, 99, 235, 0.8)',
                      ],
                      borderWidth: 0,
                    }],
                  }}
                  options={{
                    responsive: true,
                    plugins: { legend: { position: 'bottom' } },
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center h-40 text-gray-400">No transaction data yet</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
