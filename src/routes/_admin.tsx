import { createFileRoute, Outlet, useNavigate, useLocation } from '@tanstack/react-router'
import { useState, useEffect, createContext, useContext, useCallback } from 'react'
import {
  LayoutDashboard, Users, ArrowUpDown, CreditCard, Coins,
  BarChart2, Settings, LogOut, Bell, Search, ChevronRight,
  Menu, X, CheckCircle2, XCircle, Info,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Session } from '@supabase/supabase-js'

export const Route = createFileRoute('/_admin')({
  component: AdminShell,
})

// Toast context
interface Toast { id: string; type: 'success' | 'error' | 'info'; message: string }
interface ToastCtx { showToast: (type: Toast['type'], message: string) => void }
export const ToastContext = createContext<ToastCtx>({ showToast: () => {} })
export const useToast = () => useContext(ToastContext)

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/users', label: 'Users', icon: Users },
  { path: '/transactions', label: 'Transactions', icon: ArrowUpDown },
  { path: '/payment-requests', label: 'Payment Requests', icon: CreditCard },
  { path: '/gold-price', label: 'Gold Price', icon: Coins },
  { path: '/analytics', label: 'Analytics', icon: BarChart2 },
  { path: '/settings', label: 'Settings', icon: Settings },
]

function AdminShell() {
  const navigate = useNavigate()
  const location = useLocation()
  const [session, setSession] = useState<Session | null>(null)
  const [checking, setChecking] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) navigate({ to: '/login' })
      else { setSession(session); setChecking(false) }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => {
      if (!s) navigate({ to: '/login' })
      else setSession(s)
    })
    return () => subscription.unsubscribe()
  }, [navigate])

  const showToast = useCallback((type: Toast['type'], message: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate({ to: '/login' })
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#C89B3C] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading GoldBank Admin...</p>
        </div>
      </div>
    )
  }

  const userEmail = session?.user?.email || 'Admin'
  const initials = userEmail.slice(0, 2).toUpperCase()

  return (
    <ToastContext.Provider value={{ showToast }}>
      <div className="min-h-screen bg-[#F8F9FA] flex">
        {/* Sidebar overlay on mobile */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed top-0 left-0 h-full z-50 w-64 flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
          style={{ background: '#111111' }}
        >
          {/* Logo */}
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg" style={{ background: 'linear-gradient(135deg, #C89B3C, #A07828)' }}>
                🪙
              </div>
              <div>
                <p className="text-white font-bold text-sm">GoldBank</p>
                <p className="text-gray-500 text-xs">Admin Hub</p>
              </div>
            </div>
            <button className="lg:hidden text-gray-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
              <X size={18} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
              <button
                key={path}
                onClick={() => { navigate({ to: path as any }); setSidebarOpen(false) }}
                className={`sidebar-link ${location.pathname === path ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{label}</span>
                {location.pathname === path && <ChevronRight size={14} className="ml-auto opacity-60" />}
              </button>
            ))}
          </nav>

          {/* Admin profile + logout */}
          <div className="px-3 py-4 border-t border-white/10">
            <div className="flex items-center gap-3 px-3 py-2 mb-2">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: '#C89B3C' }}>
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-semibold truncate">{userEmail}</p>
                <p className="text-gray-500 text-xs">Super Admin</p>
              </div>
            </div>
            <button onClick={handleLogout} className="sidebar-link text-red-400 hover:text-red-300" style={{ color: '#F87171' }}>
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Nav */}
          <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-3 flex items-center gap-4 sticky top-0 z-30" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
            <button className="lg:hidden text-gray-500 hover:text-gray-800" onClick={() => setSidebarOpen(true)}>
              <Menu size={22} />
            </button>
            <div className="flex-1 max-w-md relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search users, transactions..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm bg-gray-50 text-[#1A1A1A] placeholder-gray-400"
              />
            </div>
            <div className="ml-auto flex items-center gap-3">
              <button className="relative p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors">
                <Bell size={20} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C89B3C]" />
              </button>
              <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: '#C89B3C' }}>
                  {initials}
                </div>
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold text-[#1A1A1A]">{userEmail.split('@')[0]}</p>
                  <p className="text-xs text-gray-400">Super Admin</p>
                </div>
              </div>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 p-4 lg:p-6">
            <Outlet />
          </main>
        </div>

        {/* Toasts */}
        <div className="toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              {toast.type === 'success' && <CheckCircle2 size={18} />}
              {toast.type === 'error' && <XCircle size={18} />}
              {toast.type === 'info' && <Info size={18} />}
              <span className="text-sm font-medium">{toast.message}</span>
              <button
                className="ml-auto opacity-70 hover:opacity-100"
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  )
}
