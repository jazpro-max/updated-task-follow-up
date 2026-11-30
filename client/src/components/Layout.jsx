import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CheckSquare,
  TrendingUp,
  Wallet,
  BookOpen,
  GraduationCap,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { getAlerts } from '../services/api';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', color: 'text-indigo-400' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks', color: 'text-emerald-400' },
  { to: '/forex', icon: TrendingUp, label: 'Forex Journal', color: 'text-blue-400' },
  { to: '/finance', icon: Wallet, label: 'Finance', color: 'text-amber-400' },
  { to: '/diary', icon: BookOpen, label: 'Diary', color: 'text-orange-400' },
  { to: '/academic', icon: GraduationCap, label: 'Academic', color: 'text-violet-400' },
  { to: '/alerts', icon: Bell, label: 'Alerts', color: 'text-rose-400' },
  { to: '/settings', icon: Settings, label: 'Settings', color: 'text-slate-400' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    getAlerts({ unread: true })
      .then((res) => setUnread(res.data.unreadCount || 0))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/40">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 text-white shadow-2xl transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
            <Sparkles size={18} />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight">MyDash</span>
            <p className="text-[10px] font-medium uppercase tracking-wider text-indigo-300">
              Personal HQ
            </p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {navItems.map(({ to, icon: Icon, label, color }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-900/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon size={18} className={color} />
              {label}
              {label === 'Alerts' && unread > 0 && (
                <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                  {unread}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 truncate rounded-xl bg-white/5 px-3 py-2">
            <p className="text-xs text-slate-400">Signed in as</p>
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md lg:px-8">
          <button
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-800">Personal Dashboard</h1>
            <p className="hidden text-xs text-slate-400 sm:block">
              Tasks · Finance · Forex · Focus
            </p>
          </div>
          <div className="ml-auto hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            Live · UGX
          </div>
        </header>
        <main className="flex-1 overflow-auto p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
