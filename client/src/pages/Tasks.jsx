import { useEffect, useState } from 'react';
import { getTasks, createTask, updateTask, deleteTask } from '../services/api';
import { format } from 'date-fns';
import { Plus, Trash2, Check, Clock, CheckSquare, Square } from 'lucide-react';

const CATEGORIES = [
  { value: 'jogging', label: 'Jogging', color: 'bg-green-100 text-green-800' },
  { value: 'tiktok', label: 'TikTok', color: 'bg-pink-100 text-pink-800' },
  { value: 'forex', label: 'Forex', color: 'bg-blue-100 text-blue-800' },
  { value: 'academic', label: 'Academic', color: 'bg-purple-100 text-purple-800' },
  { value: 'diary', label: 'Diary', color: 'bg-amber-100 text-amber-800' },
  { value: 'other', label: 'Other', color: 'bg-slate-100 text-slate-800' },
];

const emptyForm = {
  title: '',
  description: '',
  category: 'jogging',
  scheduledStart: '',
  durationMinutes: 30,
  priority: 'medium',
  status: 'pending',
};

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    getTasks(filter ? { category: filter } : {})
      .then((res) => setTasks(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    setSelected(new Set());
  }, [filter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        scheduledStart: form.scheduledStart ? new Date(form.scheduledStart).toISOString() : null,
        durationMinutes: Number(form.durationMinutes) || 30,
      };
      await createTask(payload);
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleComplete = async (task) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await updateTask(task._id, { status: newStatus });
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (submitting || bulkDeleting) return;
    if (!confirm('Delete this task?')) return;
    setSubmitting(true);
    try {
      await deleteTask(id);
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
    if (selected.size === tasks.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(tasks.map((t) => t._id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0 || bulkDeleting) return;
    if (!confirm(`Delete ${selected.size} selected task(s)?`)) return;
    setBulkDeleting(true);
    try {
      const ids = [...selected];
      for (const id of ids) {
        await deleteTask(id);
      }
      setSelected(new Set());
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete some tasks');
      load();
    } finally {
      setBulkDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Tasks & Schedule</h2>
          <p className="text-slate-500">Jogging, TikTok, Forex sessions and more</p>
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
            <Plus size={18} /> New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('')}
          disabled={submitting || bulkDeleting}
          className={`rounded-full px-3 py-1 text-sm font-medium ${
            !filter ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-700'
          }`}
        >
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => setFilter(c.value)}
            disabled={submitting || bulkDeleting}
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              filter === c.value ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card space-y-4">
          <h3 className="font-semibold">Create Task</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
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
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Start (date & time)</label>
              <input
                type="datetime-local"
                className="input"
                value={form.scheduledStart}
                onChange={(e) => setForm({ ...form, scheduledStart: e.target.value })}
                disabled={submitting}
              />
            </div>
            <div>
              <label className="label">Duration (minutes)</label>
              <input
                type="number"
                className="input"
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                min={5}
                disabled={submitting}
              />
            </div>
            <div>
              <label className="label">Priority</label>
              <select
                className="input"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                disabled={submitting}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              disabled={submitting}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save Task'}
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

      {/* Select all bar */}
      {!loading && tasks.length > 0 && (
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            onClick={toggleSelectAll}
            disabled={bulkDeleting}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900"
          >
            {selected.size === tasks.length ? (
              <CheckSquare size={18} className="text-primary-600" />
            ) : (
              <Square size={18} />
            )}
            {selected.size === tasks.length ? 'Deselect all' : 'Select all'}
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
      ) : tasks.length === 0 ? (
        <div className="card text-center text-slate-400">No tasks yet. Create one!</div>
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => {
            const cat = CATEGORIES.find((c) => c.value === t.category) || CATEGORIES[5];
            const isSelected = selected.has(t._id);
            return (
              <div
                key={t._id}
                className={`card flex flex-wrap items-center gap-3 ${
                  t.status === 'completed' ? 'opacity-60' : ''
                } ${isSelected ? 'ring-2 ring-primary-400 bg-primary-50/40' : ''}`}
              >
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
                <button
                  onClick={() => toggleComplete(t)}
                  disabled={submitting || bulkDeleting}
                  className={`rounded-full p-1.5 ${
                    t.status === 'completed'
                      ? 'bg-green-100 text-green-600'
                      : 'bg-slate-100 text-slate-400 hover:bg-green-50 hover:text-green-600'
                  }`}
                >
                  <Check size={16} />
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-medium ${
                      t.status === 'completed' ? 'line-through' : ''
                    }`}
                  >
                    {t.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className={`rounded-full px-2 py-0.5 ${cat.color}`}>{cat.label}</span>
                    {t.scheduledStart && (
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {format(new Date(t.scheduledStart), 'MMM d, HH:mm')}
                        {t.durationMinutes && ` · ${t.durationMinutes}m`}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(t._id)}
                  disabled={submitting || bulkDeleting}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
