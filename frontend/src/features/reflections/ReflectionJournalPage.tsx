import React, { useCallback, useEffect, useState } from 'react';
import { NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { ModuleItem, ReflectionItem } from '../../types';

export const ReflectionJournalPage: React.FC = () => {
  const [entries, setEntries] = useState<ReflectionItem[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [filterModule, setFilterModule] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [responseText, setResponseText] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [refRes, modRes] = await Promise.all([
        api.get('/reflections', { params: filterModule ? { module_id: filterModule } : {} }),
        api.get('/modules'),
      ]);
      setEntries(refRes.data.reflections || []);
      setModules(modRes.data.modules || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load reflection journal.'));
    } finally {
      setLoading(false);
    }
  }, [filterModule]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        response: responseText.trim(),
        module_id: moduleId || null,
      };
      if (editingId) {
        await api.put(`/reflections/${editingId}`, payload);
      } else {
        await api.post('/reflections', payload);
      }
      setEditingId(null);
      setTitle('');
      setResponseText('');
      setModuleId('');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save reflection entry.'));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (entry: ReflectionItem) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setResponseText(entry.response);
    setModuleId(entry.module_id || '');
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/reflections/${id}`);
    await loadData();
  };

  const moduleTitleMap = Object.fromEntries(modules.map((m) => [m.id, m.title]));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-tealcalm-600">Private Space</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">Personal Reflection Journal</h1>
        <p className="mt-1 text-sm text-forest-600">
          Your journal entries are strictly private to your account and are never visible to faculty or administrators.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Compose / Edit Form */}
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-3xl border border-forest-100 bg-white p-6 shadow-card lg:col-span-5 h-fit"
        >
          <div className="flex items-center gap-2">
            <NotebookPen className="h-5 w-5 text-tealcalm-600" />
            <h2 className="text-base font-bold text-forest-900">
              {editingId ? 'Edit Reflection Entry' : 'New Reflection Entry'}
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest-700">Title</label>
            <input
              type="text"
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Separating intention from competence in lab"
              className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-3.5 py-2.5 text-sm focus:border-tealcalm-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest-700">Link to UHV Module (Optional)</label>
            <select
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite px-3.5 py-2.5 text-sm focus:border-tealcalm-500 focus:outline-none"
            >
              <option value="">General Reflection</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.unit}: {m.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest-700">Reflection</label>
            <textarea
              rows={6}
              required
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Write honestly about what you observed, felt, or learned..."
              className="mt-1 w-full rounded-xl border border-forest-200 bg-warmwhite p-3.5 text-sm focus:border-tealcalm-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? 'Saving...' : editingId ? 'Update Entry' : 'Save Reflection'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setTitle('');
                  setResponseText('');
                  setModuleId('');
                }}
                className="rounded-xl border border-forest-200 px-4 py-2.5 text-xs font-semibold text-forest-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Entries History */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-forest-900">Your Entries ({entries.length})</h2>
            <select
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              className="rounded-xl border border-forest-200 bg-white px-3 py-2 text-xs font-medium text-forest-700"
            >
              <option value="">All Modules</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.unit}: {m.title}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="h-44 animate-pulse rounded-2xl bg-forest-100/50" />
          ) : entries.length === 0 ? (
            <div className="rounded-2xl border border-forest-100 bg-white p-8 text-center text-sm text-forest-500">
              No reflections recorded yet for this filter. Start writing on the left.
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="rounded-2xl border border-forest-100 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-forest-900">{entry.title}</h3>
                    <p className="mt-0.5 text-[11px] text-forest-500">
                      {entry.module_id ? moduleTitleMap[entry.module_id] || 'Module Reflection' : 'General Reflection'} •{' '}
                      {new Date(entry.updated_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEdit(entry)}
                      className="rounded-lg p-1.5 text-forest-600 hover:bg-forest-50"
                      aria-label="Edit reflection"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete reflection"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-forest-700">
                  {entry.response}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
