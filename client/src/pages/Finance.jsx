import { useEffect, useMemo, useState } from 'react';
import {
  getTransactions,
  createTransaction,
  deleteTransaction,
} from '../services/api';
import { format, isToday, startOfDay, isSameDay } from 'date-fns';
import { formatUGX } from '../utils/format';
import {
  Plus,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  CheckSquare,
  Square,
  CalendarDays,
} from 'lucide-react';

const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'rent',
  'utilities',
  'entertainment',
  'shopping',
  'health',
  'education',
  'forex-loss',
  'other',
];
const INCOME_CATEGORIES = ['salary', 'freelance', 'forex-profit', 'gift', 'other'];

const emptyForm = {
  type: 'expense',
  amount: '',
  category: 'food',
  description: '',
  date: new Date().toISOString().slice(0, 10),
  paymentMethod: 'cash',
};

export default function Finance() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    getTransactions()
      .then((res) => {
        setTransactions(res.data.data);
        setSummary(res.data.summary);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await createTransaction({
        ...form,
        amount: Number(form.amount),
        date: new Date(form.date).toISOString(),
      });
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (submitting || bulkDeleting) return;
    if (!confirm('Delete this transaction?')) return;
    setSubmitting(true);
    try {
      await deleteTransaction(id);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === transactions.length) setSelected(new Set());
    else setSelected(new Set(transactions.map((t) => t._id)));
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0 || bulkDeleting) return;
    if (!confirm('Delete ' + selected.size + ' selected transaction(s)?')) return;
    setBulkDeleting(true);
    try {
      for (const id of selected) await deleteTransaction(id);
      setSelected(new Set());
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete some transactions');
      load();
    } finally {
      setBulkDeleting(false);
    }
  };

  // Group by day for daily blocks
  const byDay = useMemo(() => {
    const map = {};
    transactions.forEach((t) => {
      const key = format(startOfDay(new Date(t.date)), 'yyyy-MM-dd');
      if (!map[key]) {
        map[key] = { date: startOfDay(new Date(t.date)), items: [], expense: 0, income: 0 };
      }
      map[key].items.push(t);
      if (t.type === 'expense') map[key].expense += t.amount;
      else map[key].income += t.amount;
    });
    return Object.values(map).sort((a, b) => b.date - a.date);
  }, [transactions]);

  const todayTotal = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'expense' && isToday(new Date(t.date)))
      .reduce((s, t) => s + t.amount, 0);
  }, [transactions]);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Finance Tracker</h2>
          <p className="text-slate-500">Income & expenses in UGX · daily totals auto-calculated</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selected.size > 0 && (
            <button className="btn-danger" onClick={handleBulkDelete} disabled={bulkDeleting || submitting}>
              <Trash2 size={18} />
              {bulkDeleting ? 'Deleting…' : 'Delete (' + selected.size + ')'}
            </button>
          )}
          <button
            className="btn-primary"
            onClick={() => setShowForm(!showForm)}
            disabled={submitting || bulkDeleting}
          >
            <Plus size={18} /> Add Transaction
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="stat-card bg-gradient-to-br from-emerald-500 to-teal-600">
          <p className="text-sm text-emerald-100">Income</p>
          <p className="mt-1 text-xl font-bold">{formatUGX(summary.income)}</p>
        </div>
        <div className="stat-card bg-gradient-to-br from-rose-500 to-orange-500">
          <p className="text-sm text-rose-100">Expenses</p>
          <p className="mt-1 text-xl font-bold">{formatUGX(summary.expense)}</p>
        </div>
        <div className="stat-card bg-gradient-to-br from-indigo-500 to-blue-600">
          <p className="text-sm text-indigo-100">Balance</p>
          <p className="mt-1 text-xl font-bold">{formatUGX(summary.balance)}</p>
        </div>
        <div className="stat-card bg-gradient-to-br from-amber-500 to-yellow-500">
          <p className="text-sm text-amber-100">Today spent</p>
          <p className="mt-1 text-xl font-bold">{formatUGX(todayTotal)}</p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card space-y-4 border-indigo-100 shadow-md">
          <h3 className="font-semibold text-slate-800">New Transaction (UGX)</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label">Type</label>
              <select
                className="input"
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value,
                    category: e.target.value === 'income' ? 'salary' : 'food',
                  })
                }
                disabled={submitting}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="label">Amount (UGX)</label>
              <input
                type="number"
                step="1"
                min="0"
                className="input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
                disabled={submitting}
                placeholder="e.g. 15000"
              />
            </div>
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                disabled={submitting}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                className="input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                disabled={submitting}
              />
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select
                className="input"
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                disabled={submitting}
              >
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="mobile-money">Mobile Money</option>
                <option value="bank">Bank</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Notes / comment (Enter for new lines)</label>
            <textarea
              className="input min-h-[100px] resize-y"
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              disabled={submitting}
              placeholder={'Item details...\nSecond line...\nThird line...'}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowForm(false)}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!loading && transactions.length > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            onClick={toggleSelectAll}
            disabled={bulkDeleting}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900"
          >
            {selected.size === transactions.length ? (
              <CheckSquare size={18} className="text-indigo-600" />
            ) : (
              <Square size={18} />
            )}
            {selected.size === transactions.length ? 'Deselect all' : 'Select all'}
          </button>
          {selected.size > 0 && <span className="text-slate-500">{selected.size} selected</span>}
        </div>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : byDay.length === 0 ? (
        <div className="card text-center text-slate-400">No transactions yet · start in UGX</div>
      ) : (
        <div className="space-y-5">
          {byDay.map((day) => (
            <div
              key={day.date.toISOString()}
              className={
                'overflow-hidden rounded-2xl border shadow-sm ' +
                (isToday(day.date)
                  ? 'border-indigo-200 bg-gradient-to-br from-white to-indigo-50/50'
                  : 'border-slate-100 bg-white')
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <CalendarDays size={16} className="text-indigo-500" />
                  <span className="font-semibold text-slate-800">
                    {format(day.date, 'EEEE, MMM d, yyyy')}
                  </span>
                  {isToday(day.date) && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      TODAY
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 text-sm">
                  <span className="font-medium text-emerald-600">+{formatUGX(day.income)}</span>
                  <span className="font-medium text-rose-600">-{formatUGX(day.expense)}</span>
                  <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                    Net {formatUGX(day.income - day.expense)}
                  </span>
                </div>
              </div>
              <div className="divide-y divide-slate-50">
                {day.items.map((t) => {
                  const isSelected = selected.has(t._id);
                  return (
                    <div
                      key={t._id}
                      className={
                        'flex flex-wrap items-start justify-between gap-3 px-4 py-3 ' +
                        (isSelected ? 'bg-indigo-50/60' : '')
                      }
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSelect(t._id)}
                          disabled={bulkDeleting}
                          className="mt-0.5 text-slate-400 hover:text-indigo-600"
                        >
                          {isSelected ? (
                            <CheckSquare size={18} className="text-indigo-600" />
                          ) : (
                            <Square size={18} />
                          )}
                        </button>
                        {t.type === 'income' ? (
                          <ArrowUpCircle className="mt-0.5 text-emerald-500" size={18} />
                        ) : (
                          <ArrowDownCircle className="mt-0.5 text-rose-500" size={18} />
                        )}
                        <div>
                          <p className="font-medium capitalize text-slate-800">{t.category}</p>
                          {t.description && (
                            <p className="mt-0.5 whitespace-pre-wrap text-xs text-slate-500">
                              {t.description}
                            </p>
                          )}
                          <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">
                            {t.paymentMethod?.replace('-', ' ')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={
                            'font-bold ' + (t.type === 'income' ? 'text-emerald-600' : 'text-rose-600')
                          }
                        >
                          {t.type === 'income' ? '+' : '-'}
                          {formatUGX(t.amount)}
                        </span>
                        <button
                          onClick={() => handleDelete(t._id)}
                          disabled={submitting || bulkDeleting}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
