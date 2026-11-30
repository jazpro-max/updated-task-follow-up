import { useEffect, useState } from 'react';
import { getAlerts, markAlertRead, markAllAlertsRead, deleteAlert } from '../services/api';
import { format } from 'date-fns';
import {
  Bell,
  Check,
  Trash2,
  CheckCheck,
  AlertTriangle,
  Wallet,
  Clock,
  BookOpen,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';

// Bright colour themes by alert type
const ALERT_STYLES = {
  'expense-threshold': {
    bg: 'bg-red-100',
    border: 'border-l-4 border-l-red-500',
    iconBg: 'bg-red-500',
    icon: Wallet,
    badge: 'bg-red-500 text-white',
  },
  'task-reminder': {
    bg: 'bg-amber-100',
    border: 'border-l-4 border-l-amber-500',
    iconBg: 'bg-amber-500',
    icon: Clock,
    badge: 'bg-amber-500 text-white',
  },
  'forex-reminder': {
    bg: 'bg-blue-100',
    border: 'border-l-4 border-l-blue-500',
    iconBg: 'bg-blue-500',
    icon: TrendingUp,
    badge: 'bg-blue-500 text-white',
  },
  'forex-session': {
    bg: 'bg-blue-100',
    border: 'border-l-4 border-l-blue-500',
    iconBg: 'bg-blue-500',
    icon: TrendingUp,
    badge: 'bg-blue-500 text-white',
  },
  'jogging-reminder': {
    bg: 'bg-emerald-100',
    border: 'border-l-4 border-l-emerald-500',
    iconBg: 'bg-emerald-500',
    icon: Clock,
    badge: 'bg-emerald-500 text-white',
  },
  'tiktok-time': {
    bg: 'bg-pink-100',
    border: 'border-l-4 border-l-pink-500',
    iconBg: 'bg-pink-500',
    icon: Bell,
    badge: 'bg-pink-500 text-white',
  },
  'tiktok-reminder': {
    bg: 'bg-pink-100',
    border: 'border-l-4 border-l-pink-500',
    iconBg: 'bg-pink-500',
    icon: Bell,
    badge: 'bg-pink-500 text-white',
  },
  'academic-due': {
    bg: 'bg-violet-100',
    border: 'border-l-4 border-l-violet-500',
    iconBg: 'bg-violet-500',
    icon: GraduationCap,
    badge: 'bg-violet-500 text-white',
  },
  'academic-reminder': {
    bg: 'bg-violet-100',
    border: 'border-l-4 border-l-violet-500',
    iconBg: 'bg-violet-500',
    icon: GraduationCap,
    badge: 'bg-violet-500 text-white',
  },
  'diary-prompt': {
    bg: 'bg-orange-100',
    border: 'border-l-4 border-l-orange-500',
    iconBg: 'bg-orange-500',
    icon: BookOpen,
    badge: 'bg-orange-500 text-white',
  },
  'diary-reminder': {
    bg: 'bg-orange-100',
    border: 'border-l-4 border-l-orange-500',
    iconBg: 'bg-orange-500',
    icon: BookOpen,
    badge: 'bg-orange-500 text-white',
  },
  custom: {
    bg: 'bg-cyan-100',
    border: 'border-l-4 border-l-cyan-500',
    iconBg: 'bg-cyan-500',
    icon: AlertTriangle,
    badge: 'bg-cyan-500 text-white',
  },
};

const DEFAULT_STYLE = {
  bg: 'bg-yellow-100',
  border: 'border-l-4 border-l-yellow-500',
  iconBg: 'bg-yellow-500',
  icon: Bell,
  badge: 'bg-yellow-500 text-white',
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    getAlerts()
      .then((res) => {
        setAlerts(res.data.data);
        setUnreadCount(res.data.unreadCount);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleRead = async (id) => {
    if (busy) return;
    setBusy(true);
    try {
      await markAlertRead(id);
      load();
    } finally {
      setBusy(false);
    }
  };

  const handleReadAll = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await markAllAlertsRead();
      load();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteAlert(id);
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Alerts</h2>
          <p className="text-slate-500">
            {unreadCount > 0 ? (
              <span className="inline-flex items-center gap-2">
                <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-bold text-white">
                  {unreadCount}
                </span>
                unread notification{unreadCount > 1 ? 's' : ''}
              </span>
            ) : (
              'All caught up ✨'
            )}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            className="btn-primary bg-emerald-600 hover:bg-emerald-700"
            onClick={handleReadAll}
            disabled={busy}
          >
            <CheckCheck size={16} />
            {busy ? 'Working…' : 'Mark all read'}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
        </div>
      ) : alerts.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-14 text-slate-400">
          <div className="rounded-full bg-slate-100 p-4">
            <Bell size={32} />
          </div>
          <p className="font-medium">No alerts yet</p>
          <p className="text-sm">Reminders and expense warnings will show up here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((a) => {
            const style = ALERT_STYLES[a.type] || DEFAULT_STYLE;
            const Icon = style.icon;
            const isUnread = !a.isRead;

            return (
              <div
                key={a._id}
                className={`rounded-xl p-4 shadow-sm transition ${style.bg} ${style.border} ${
                  isUnread ? 'shadow-md' : 'opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 rounded-full p-2.5 text-white ${style.iconBg}`}>
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">{a.title}</p>
                      {isUnread && (
                        <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          New
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}
                      >
                        {a.type.replace(/-/g, ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{a.message}</p>
                    <p className="mt-2 text-xs font-medium text-slate-500">
                      {format(new Date(a.createdAt), 'EEE, MMM d · HH:mm')}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1">
                    {isUnread && (
                      <button
                        onClick={() => handleRead(a._id)}
                        disabled={busy}
                        className="rounded-lg bg-white/80 p-2 text-emerald-600 shadow-sm hover:bg-white hover:text-emerald-700 disabled:opacity-40"
                        title="Mark as read"
                      >
                        <Check size={16} />
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(a._id)}
                      disabled={busy}
                      className="rounded-lg bg-white/80 p-2 text-red-500 shadow-sm hover:bg-white hover:text-red-700 disabled:opacity-40"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
