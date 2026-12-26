import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Droplets, TrendingDown, Calendar, Download } from 'lucide-react';
import api from '../api';

const WaterUsage = () => {
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/irrigation/usage')
      .then(r => setUsage(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <p className="text-slate-400 text-sm">Loading water usage...</p>
    </div>
  );

  if (!usage) return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
      <div className="flex items-center gap-2">
        <Droplets className="w-5 h-5 text-cyan-400" />
        <h3 className="text-lg font-bold text-slate-200">Water Usage Tracker</h3>
        <span className="text-xs text-slate-500 ml-auto">@ 2 L/min flow rate</span>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-slate-400">This Week</span>
          </div>
          <p className="text-3xl font-light text-white">{usage.week.litres}<span className="text-lg text-slate-400"> L</span></p>
          <p className="text-xs text-slate-500 mt-1">{usage.week.cycles} cycles</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4 text-green-400" />
            <span className="text-xs text-slate-400">This Month</span>
          </div>
          <p className="text-3xl font-light text-white">{usage.month.litres}<span className="text-lg text-slate-400"> L</span></p>
          <p className="text-xs text-slate-500 mt-1">{usage.month.cycles} cycles</p>
        </div>
      </div>

      {/* Daily bar chart */}
      {usage.daily?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 mb-3">Daily usage — last 7 days (litres)</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={usage.daily} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }}
                labelStyle={{ color: '#94a3b8' }}
                formatter={v => [`${v} L`, 'Water used']}
              />
              <Bar dataKey="litres" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Per-row breakdown */}
      {usage.byRow?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 mb-3">Monthly breakdown by row</p>
          <div className="space-y-2">
            {usage.byRow.map(r => (
              <div key={r.plantRow} className="flex items-center gap-3">
                <span className="text-sm text-slate-300 w-32 truncate">{r.plantRow}</span>
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-2 bg-cyan-500 rounded-full"
                    style={{ width: `${Math.min((r.litres / usage.month.litres) * 100, 100)}%` }} />
                </div>
                <span className="text-xs text-slate-400 w-16 text-right">{r.litres} L</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WaterUsage;
