import { useEffect, useState } from 'react';
import { Loader2, Trash2, Pencil, Download, RefreshCw, X } from 'lucide-react';
import {
  getRecords,
  deleteRecord,
  updateRecord,
  exportJSON,
  exportCSV,
  createRecord,
} from '../services/api';
import SearchBar from '../components/SearchBar';

export default function History() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ notes: '', startDate: '', endDate: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getRecords();
      setRecords(res.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this record?')) return;
    try {
      await deleteRecord(id);
      setRecords((r) => r.filter((x) => x._id !== id));
      setMsg('Record deleted');
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (rec) => {
    setEditing(rec._id);
    setForm({
      notes: rec.notes || '',
      startDate: rec.startDate ? String(rec.startDate).slice(0, 10) : '',
      endDate: rec.endDate ? String(rec.endDate).slice(0, 10) : '',
    });
  };

  const saveEdit = async () => {
    try {
      const res = await updateRecord(editing, form);
      setRecords((list) => list.map((r) => (r._id === editing ? res.data : r)));
      setEditing(null);
      setMsg('Record updated');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveLocation = async (loc) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await createRecord({
        locationName: loc.name,
        country: loc.country || '',
        latitude: loc.latitude,
        longitude: loc.longitude,
        startDate: today,
        endDate: today,
        notes: 'Added from History page',
      });
      setRecords((r) => [res.data, ...r]);
      setMsg('Location saved with weather data');
    } catch (err) {
      setError(err.message);
    }
  };

  const download = async (type) => {
    try {
      const blob = type === 'json' ? await exportJSON() : await exportCSV();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = type === 'json' ? 'weatherwise-records.json' : 'weatherwise-records.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Search History</h2>
          <p className="text-slate-400 text-sm mt-1">Saved weather records · full CRUD</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm bg-white/5 hover:bg-white/10"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            onClick={() => download('json')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm bg-sky-500/15 text-sky-300 border border-sky-500/30"
          >
            <Download size={14} /> JSON
          </button>
          <button
            onClick={() => download('csv')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
          >
            <Download size={14} /> CSV
          </button>
        </div>
      </div>

      <div>
        <p className="text-sm text-slate-400 mb-2">Quick-add a location to history:</p>
        <SearchBar onSelect={handleSaveLocation} onUseLocation={() => {}} loadingLocation={false} />
      </div>

      {msg && (
        <div className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2 flex justify-between">
          {msg}
          <button onClick={() => setMsg('')}><X size={14} /></button>
        </div>
      )}
      {error && (
        <div className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="animate-spin" /> Loading records...
        </div>
      ) : records.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          No saved records yet. Search and save from the Dashboard or add above.
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((r) => (
            <div key={r._id} className="glass rounded-xl p-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {r.locationName}
                    {r.country ? `, ${r.country}` : ''}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {r.latitude?.toFixed(3)}, {r.longitude?.toFixed(3)} ·{' '}
                    {r.startDate ? String(r.startDate).slice(0, 10) : '—'} →{' '}
                    {r.endDate ? String(r.endDate).slice(0, 10) : '—'}
                  </p>
                  {r.weatherData?.weatherDescription && (
                    <p className="text-sm text-slate-300 mt-1">
                      {r.weatherData.weatherDescription}
                      {r.weatherData.temperature != null &&
                        ` · ${Math.round(r.weatherData.temperature)}°C`}
                    </p>
                  )}
                  {r.notes && <p className="text-xs text-slate-500 mt-1">{r.notes}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => startEdit(r)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                    title="Edit"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(r._id)}
                    className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {editing === r._id && (
                <div className="mt-4 pt-4 border-t border-slate-700/40 grid sm:grid-cols-3 gap-3">
                  <label className="text-xs text-slate-400">
                    Start date
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-lg bg-white/5 border border-slate-600/40 text-sm"
                    />
                  </label>
                  <label className="text-xs text-slate-400">
                    End date
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-lg bg-white/5 border border-slate-600/40 text-sm"
                    />
                  </label>
                  <label className="text-xs text-slate-400">
                    Notes
                    <input
                      type="text"
                      value={form.notes}
                      onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 rounded-lg bg-white/5 border border-slate-600/40 text-sm"
                    />
                  </label>
                  <div className="sm:col-span-3 flex gap-2">
                    <button
                      onClick={saveEdit}
                      className="px-4 py-2 rounded-lg bg-sky-500/20 text-sky-300 text-sm border border-sky-500/30"
                    >
                      Save changes
                    </button>
                    <button
                      onClick={() => setEditing(null)}
                      className="px-4 py-2 rounded-lg bg-white/5 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
