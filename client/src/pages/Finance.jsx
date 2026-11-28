import { useEffect, useState } from 'react';
import {
  getTransactions,
  createTransaction,
  deleteTransaction,
} from '../services/api';
import { format } from 'date-fns';
import {
  Plus,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  CheckSquare,
  Square,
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
    if (selected.size === transactions.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(transactions.map((t) => t._id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0 || bulkDeleting) return;
    if (!confirm(`Delete ${selected.size} selected transaction(s)?`)) return;
    setBulkDeleting(true);
    try {
      const ids = [...selected];
      for (const id of ids) {
        await deleteTransaction(id);
      }
      setSelected(new Set());
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete some transactions');
      load();
    } finally {
      setBulkDeleting(false);
    }
  };

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Finance Tracker</h2>
          <p className="text-slate-500">Income, expenses & alerts for large spends</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {selected.size > 0 && (
            <button
              className="btn-danger"
              onClick={handleBulkDelete}
              disabled={bulkDeleting || submitting}
            >
              <Trash2 size={18} />
              {bulkDeleting ? 'Deleting…' : `Delete (${selected.size})`}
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

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-3">
          <ArrowUpCircle className="text-green-500" size={28} />
          <div>
            <p className="text-sm text-slate-500">Income</p>
            <p className="text-xl font-bold text-green-600">${summary.income.toFixed(2)}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3">
          <ArrowDownCircle className="text-red-500" size={28} />
          <div>
            <p className="text-sm text-slate-500">Expenses</p>
            <p className="text-xl font-bold text-red-600">${summary.expense.toFixed(2)}</p>
          </div>
        </div>
        <div className="card">
          <p className="text-sm text-slate-500">Balance</p>
          <p
            className={`text-xl font-bold ${
              summary.balance >= 0 ? 'text-slate-900' : 'text-red-600'
            }`}
          >
            ${summary.balance.toFixed(2)}
          </p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card space-y-4">
          <h3 className="font-semibold">New Transaction</h3>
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
              <label className="label">Amount</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
                disabled={submitting}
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
            <div className="sm:col-span-2">
              <label className="label">Description</label>
              <input
                className="input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                disabled={submitting}
              />
            </div>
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

      {/* Select all */}
      {!loading && transactions.length > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            onClick={toggleSelectAll}
            disabled={bulkDeleting}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900"
          >
            {selected.size === transactions.length ? (
              <CheckSquare size={18} className="text-primary-600" />
            ) : (
              <Square size={18} />
            )}
            {selected.size === transactions.length ? 'Deselect all' : 'Select all'}
          </button>
          {selected.size > 0 && (
            <span className="text-slate-500">{selected.size} selected</span>
          )}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="card text-center text-slate-400">No transactions yet</div>
      ) : (
        <div className="space-y-2">
          {transactions.map((t) => {
            const isSelected = selected.has(t._id);
            return (
              <div
                key={t._id}
                className={`card flex flex-wrap items-center justify-between gap-3 py-3 ${
                  isSelected ? 'ring-2 ring-primary-400 bg-primary-50/40' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleSelect(t._id)}
                    disabled={bulkDeleting}
                    className="text-slate-400 hover:text-primary-600"
                  >
                    {isSelected ? (
                      <CheckSquare size={20} className="text-primary-600" />
                    ) : (
                      <Square size={20} />
                    )}
                  </button>
                  {t.type === 'income' ? (
                    <ArrowUpCircle className="text-green-500" size={20} />
                  ) : (
                    <ArrowDownCircle className="text-red-500" size={20} />
                  )}
                  <div>
                    <p className="font-medium capitalize">{t.category}</p>
                    <p className="text-xs text-slate-500">
                      {format(new Date(t.date), 'MMM d, yyyy')}
                      {t.description && ` · ${t.description}`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-semibold ${
                      t.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}
                  >
                    {t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleDelete(t._id)}
                    disabled={submitting || bulkDeleting}
                    className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
