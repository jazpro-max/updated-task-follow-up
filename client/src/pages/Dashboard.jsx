import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTasks, getTransactions, getAlerts } from '../services/api';
import { format, isToday, startOfDay, subDays, isSameDay } from 'date-fns';
import { formatUGX, formatUGXShort } from '../utils/format';
import {
  CheckSquare,
  Wallet,
  Bell,
  ArrowRight,
  Calendar,
  Target,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const PIE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#14b8a6'];

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getTasks(), getTransactions(), getAlerts({ unread: true })])
      .then(([tasksRes, txRes, alertsRes]) => {
        setTasks(tasksRes.data.data || []);
        setTransactions(txRes.data.data || []);
        setSummary(txRes.data.summary || { income: 0, expense: 0, balance: 0 });
        setAlerts(alertsRes.data.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const todayTasks = pendingTasks.filter(
    (t) => t.scheduledStart && isToday(new Date(t.scheduledStart))
  );

  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = startOfDay(subDays(new Date(), i));
      const spent = transactions
        .filter((t) => t.type === 'expense' && isSameDay(new Date(t.date), d))
        .reduce((s, t) => s + t.amount, 0);
      const income = transactions
        .filter((t) => t.type === 'income' && isSameDay(new Date(t.date), d))
        .reduce((s, t) => s + t.amount, 0);
      days.push({
        label: format(d, 'EEE'),
        full: format(d, 'MMM d'),
        spent,
        income,
        isToday: isToday(d),
      });
    }
    return days;
  }, [transactions]);

  const todayExpenses = useMemo(
    () => transactions.filter((t) => t.type === 'expense' && isToday(new Date(t.date))),
    [transactions]
  );
  const todayTotal = todayExpenses.reduce((s, t) => s + t.amount, 0);

  const todayByCategory = useMemo(() => {
    const map = {};
    todayExpenses.forEach((t) => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [todayExpenses]);

  const expenseByCategory = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [transactions]);

  const tips = useMemo(() => {
    const list = [];
    const avgDaily = last7Days.reduce((s, d) => s + d.spent, 0) / 7 || 0;
    if (todayTotal > avgDaily * 1.4 && avgDaily > 0) {
      list.push({
        type: 'warn',
        title: 'Spending above average',
        text: 'Today ' + formatUGX(todayTotal) + ' vs 7-day avg ' + formatUGX(avgDaily) + '. Pause non-essentials if you can.',
      });
    }
    if (todayTasks.length > 0) {
      list.push({
        type: 'info',
        title: todayTasks.length + ' task(s) due today',
        text: todayTasks.slice(0, 3).map((t) => t.title).join(' · '),
      });
    }
    if (summary.balance < 0) {
      list.push({
        type: 'warn',
        title: 'Negative balance',
        text: 'You are at ' + formatUGX(summary.balance) + '. Review recent expenses.',
      });
    }
    if (pendingTasks.some((t) => t.category === 'jogging')) {
      list.push({
        type: 'ok',
        title: 'Jogging on the plan',
        text: 'Keep the streak — movement helps focus for Forex and study.',
      });
    }
    if (list.length === 0) {
      list.push({
        type: 'ok',
        title: 'All clear',
        text: 'No urgent flags. Log expenses and schedule your next session.',
      });
    }
    return list.slice(0, 4);
  }, [todayTotal, last7Days, todayTasks, summary.balance, pendingTasks]);

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const maxSpent = Math.max(...last7Days.map((x) => x.spent), 1);
  const weekSpent = last7Days.reduce((s, d) => s + d.spent, 0);

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-xl sm:p-8">
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 flex items-center gap-2 text-sm font-medium text-indigo-100">
              <Sparkles size={16} /> {format(new Date(), 'EEEE, MMMM d')}
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Your command center</h2>
            <p className="mt-1 max-w-md text-sm text-indigo-100">
              Track UGX spending, tasks, and trends in one place.
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
            <p className="text-xs font-medium text-indigo-100">Today spent</p>
            <p className="text-xl font-bold">{formatUGX(todayTotal)}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link to="/finance" className="stat-card bg-gradient-to-br from-emerald-500 to-teal-600">
          <p className="text-sm font-medium text-emerald-100">Income</p>
          <p className="mt-1 text-2xl font-bold">{formatUGXShort(summary.income)}</p>
        </Link>
        <Link to="/finance" className="stat-card bg-gradient-to-br from-rose-500 to-orange-500">
          <p className="text-sm font-medium text-rose-100">Expenses</p>
          <p className="mt-1 text-2xl font-bold">{formatUGXShort(summary.expense)}</p>
        </Link>
        <Link to="/finance" className="stat-card bg-gradient-to-br from-indigo-500 to-blue-600">
          <p className="text-sm font-medium text-indigo-100">Balance</p>
          <p className="mt-1 text-2xl font-bold">{formatUGXShort(summary.balance)}</p>
        </Link>
        <Link to="/tasks" className="stat-card bg-gradient-to-br from-violet-500 to-purple-600">
          <p className="text-sm font-medium text-violet-100">Pending tasks</p>
          <p className="mt-1 text-2xl font-bold">{pendingTasks.length}</p>
          <p className="mt-1 text-xs text-violet-100">{todayTasks.length} due today</p>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800">7-day spending trend</h3>
              <p className="text-xs text-slate-500">Daily expenses in UGX</p>
            </div>
            <Target size={18} className="text-indigo-500" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last7Days}>
                <defs>
                  <linearGradient id="spentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#94a3b8"
                  tickFormatter={(v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)}
                />
                <Tooltip
                  formatter={(v) => [formatUGX(v), 'Spent']}
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
                />
                <Area type="monotone" dataKey="spent" stroke="#6366f1" strokeWidth={2.5} fill="url(#spentGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card lg:col-span-2">
          <h3 className="mb-1 font-bold text-slate-800">Expense mix</h3>
          <p className="mb-4 text-xs text-slate-500">Top categories</p>
          {expenseByCategory.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">No expenses yet</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {expenseByCategory.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatUGX(v)} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-800">Daily money used</h3>
            <p className="text-xs text-slate-500">
              Last 7 days · each block is one day · totals auto-calculated
            </p>
          </div>
          <Link to="/finance" className="text-sm font-semibold text-indigo-600 hover:underline">
            Open finance <ArrowRight size={14} className="inline" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {last7Days.map((d) => (
            <div
              key={d.full}
              className={
                'rounded-2xl border p-3 transition ' +
                (d.isToday
                  ? 'border-indigo-300 bg-gradient-to-br from-indigo-50 to-violet-50 shadow-md'
                  : 'border-slate-100 bg-slate-50/80')
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{d.label}</span>
                {d.isToday && (
                  <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    TODAY
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{d.full}</p>
              <p className="mt-2 text-sm font-bold text-slate-800">{formatUGX(d.spent)}</p>
              <p className="text-[10px] font-medium text-emerald-600">+{formatUGXShort(d.income)} in</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                  style={{ width: Math.min(100, (d.spent / maxSpent) * 100) + '%' }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white">
          <span>
            7-day total spent: <strong>{formatUGX(weekSpent)}</strong>
          </span>
          <span className="text-slate-400">|</span>
          <span>
            Avg / day: <strong>{formatUGX(weekSpent / 7)}</strong>
          </span>
          <span className="text-slate-400">|</span>
          <span>
            Today: <strong className="text-amber-300">{formatUGX(todayTotal)}</strong>
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-1 font-bold text-slate-800">Today by category</h3>
          <p className="mb-4 text-xs text-slate-500">What you spent today</p>
          {todayByCategory.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No expenses logged today</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={todayByCategory} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11 }}
                    tickFormatter={(v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)}
                  />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatUGX(v)} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="mb-4 flex items-center gap-2">
            <AlertCircle className="text-amber-500" size={20} />
            <h3 className="font-bold text-slate-800">Smart reminders</h3>
          </div>
          <div className="space-y-3">
            {tips.map((tip, i) => (
              <div
                key={i}
                className={
                  'rounded-xl border-l-4 p-3 ' +
                  (tip.type === 'warn'
                    ? 'border-l-amber-500 bg-amber-50'
                    : tip.type === 'ok'
                    ? 'border-l-emerald-500 bg-emerald-50'
                    : 'border-l-indigo-500 bg-indigo-50')
                }
              >
                <p className="text-sm font-semibold text-slate-800">{tip.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{tip.text}</p>
              </div>
            ))}
          </div>
          {alerts.length > 0 && (
            <Link
              to="/alerts"
              className="mt-4 flex items-center justify-between rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <span className="flex items-center gap-2">
                <Bell size={16} /> {alerts.length} unread alert{alerts.length > 1 ? 's' : ''}
              </span>
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="text-indigo-500" size={20} />
            <h3 className="font-bold text-slate-800">Upcoming tasks</h3>
          </div>
          <Link to="/tasks" className="text-sm font-semibold text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        {pendingTasks.length === 0 ? (
          <p className="text-sm text-slate-400">No pending tasks — nice work.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pendingTasks.slice(0, 6).map((t) => (
              <li key={t._id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-medium text-slate-800">{t.title}</p>
                  <p className="text-xs capitalize text-slate-500">
                    {t.category}
                    {t.scheduledStart && ' · ' + format(new Date(t.scheduledStart), 'MMM d, HH:mm')}
                  </p>
                </div>
                <span
                  className={
                    'rounded-full px-2.5 py-0.5 text-xs font-semibold ' +
                    (t.priority === 'high'
                      ? 'bg-rose-100 text-rose-700'
                      : t.priority === 'medium'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-600')
                  }
                >
                  {t.priority}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
