import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTasks, getTransactions, getAlerts } from '../services/api';
import { format } from 'date-fns';
import {
  CheckSquare,
  TrendingUp,
  Wallet,
  Bell,
  ArrowRight,
} from 'lucide-react';

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [finance, setFinance] = useState({ income: 0, expense: 0, balance: 0 });
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getTasks({ status: 'pending' }),
      getTransactions(),
      getAlerts({ unread: true }),
    ])
      .then(([tasksRes, txRes, alertsRes]) => {
        setTasks(tasksRes.data.data.slice(0, 5));
        setFinance(txRes.data.summary);
        setAlerts(alertsRes.data.data.slice(0, 5));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  const cards = [
    {
      title: 'Pending Tasks',
      value: tasks.length,
      icon: CheckSquare,
      color: 'bg-blue-500',
      link: '/tasks',
    },
    {
      title: 'Balance',
      value: `UGX{finance.balance.toFixed(2)}`,
      icon: Wallet,
      color: 'bg-emerald-500',
      link: '/finance',
    },
    {
      title: 'Income',
      value: `UGX{finance.income.toFixed(2)}`,
      icon: TrendingUp,
      color: 'bg-green-500',
      link: '/finance',
    },
    {
      title: 'Unread Alerts',
      value: alerts.length,
      icon: Bell,
      color: 'bg-amber-500',
      link: '/alerts',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
        <p className="text-slate-500">Overview of your day and finances</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.title}
            to={c.link}
            className="card flex items-center gap-4 transition hover:shadow-md"
          >
            <div className={`rounded-xl p-3 text-white ${c.color}`}>
              <c.icon size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">{c.title}</p>
              <p className="text-xl font-bold">{c.value}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming tasks */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">Upcoming Tasks</h3>
            <Link to="/tasks" className="text-sm text-primary-600 hover:underline">
              View all <ArrowRight size={14} className="inline" />
            </Link>
          </div>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-400">No pending tasks</p>
          ) : (
            <ul className="space-y-3">
              {tasks.map((t) => (
                <li
                  key={t._id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                >
                  <div>
                    <p className="font-medium text-sm">{t.title}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {t.category}
                      {t.scheduledStart &&
                        ` · ${format(new Date(t.scheduledStart), 'MMM d, HH:mm')}`}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      t.priority === 'high'
                        ? 'bg-red-100 text-red-700'
                        : t.priority === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t.priority}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent alerts */}
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">Recent Alerts</h3>
            <Link to="/alerts" className="text-sm text-primary-600 hover:underline">
              View all <ArrowRight size={14} className="inline" />
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="text-sm text-slate-400">No unread alerts</p>
          ) : (
            <ul className="space-y-3">
              {alerts.map((a) => (
                <li key={a._id} className="rounded-lg bg-amber-50 px-3 py-2">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-slate-600">{a.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
