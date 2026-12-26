import { useState, useEffect } from 'react';
import api from '../api';
import { Clock, Plus, Trash2, ToggleLeft, ToggleRight, CalendarClock } from 'lucide-react';

const pad = n => String(n).padStart(2, '0');

const formatTime = (hour, minute) => {
  const h = hour % 12 || 12;
  const ampm = hour < 12 ? 'AM' : 'PM';
  return `${pad(h)}:${pad(minute)} ${ampm}`;
};

export default function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [sensors,   setSensors]   = useState([]);
  const [form, setForm] = useState({ plantRow: '', hour: '6', minute: '0', duration: '10' });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');

  useEffect(() => {
    api.get('/api/schedules').then(r => setSchedules(r.data)).catch(console.error);
    api.get('/api/sensors').then(r => setSensors(r.data)).catch(console.error);
  }, []);

  const plantRows = [...new Set(sensors.map(s => s.plantRow))];

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.plantRow) { setError('Select a plant row'); return; }
    setSaving(true);
    try {
      const { data } = await api.post('/api/schedules', {
        plantRow: form.plantRow,
        hour:     parseInt(form.hour),
        minute:   parseInt(form.minute),
        duration: parseInt(form.duration),
      });
      setSchedules(prev => [...prev, data]);
      setForm({ plantRow: '', hour: '6', minute: '0', duration: '10' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const toggleSchedule = async (id, enabled) => {
    try {
      const { data } = await api.patch(`/api/schedules/${id}`, { enabled: !enabled });
      setSchedules(prev => prev.map(s => s._id === id ? data : s));
    } catch (err) { console.error(err); }
  };

  const deleteSchedule = async (id) => {
    try {
      await api.delete(`/api/schedules/${id}`);
      setSchedules(prev => prev.filter(s => s._id !== id));
    } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-3xl mx-auto">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-slate-800 mb-2">Auto-Irrigation Schedules</h1>
        <p className="text-slate-600">Set daily irrigation schedules — the system irrigates automatically at the specified time</p>
      </div>

      {/* Add schedule form */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/20">
        <h3 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
          <Plus className="w-5 h-5 text-green-500" /> Add New Schedule
        </h3>
        {error && <p className="text-red-600 text-sm mb-4 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Plant Row</label>
            <select value={form.plantRow} onChange={e => setForm(f => ({ ...f, plantRow: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent">
              <option value="">Select row...</option>
              {plantRows.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
            <input type="number" min="1" max="60" value={form.duration}
              onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hour (0–23)</label>
            <input type="number" min="0" max="23" value={form.hour}
              onChange={e => setForm(f => ({ ...f, hour: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Minute (0–59)</label>
            <input type="number" min="0" max="59" value={form.minute}
              onChange={e => setForm(f => ({ ...f, minute: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent" />
          </div>

          <div className="sm:col-span-2">
            <button type="submit" disabled={saving}
              className="w-full py-2.5 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : 'Add Schedule'}
            </button>
          </div>
        </form>
      </div>

      {/* Schedule list */}
      <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/20">
        <h3 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-green-500" /> Active Schedules
        </h3>
        {schedules.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No schedules yet — add one above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {schedules.map(s => (
              <div key={s._id} className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                s.enabled ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50 opacity-60'
              }`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center">
                    <Clock className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{s.plantRow}</p>
                    <p className="text-sm text-gray-600">
                      Daily at {formatTime(s.hour, s.minute)} · {s.duration} min
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => toggleSchedule(s._id, s.enabled)}
                    className="text-gray-500 hover:text-green-600 transition-colors">
                    {s.enabled
                      ? <ToggleRight className="w-7 h-7 text-green-500" />
                      : <ToggleLeft  className="w-7 h-7 text-gray-400"  />}
                  </button>
                  <button onClick={() => deleteSchedule(s._id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
