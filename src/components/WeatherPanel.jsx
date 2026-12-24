import { useState, useEffect } from 'react';
import api from '../api';
import { CloudSun, CloudRain, Droplets, Thermometer, MapPin, Umbrella } from 'lucide-react';

const DECISION_STYLES = {
  postpone:     { label: 'Irrigation Postponed',        color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/30',  icon: Umbrella },
  irrigate:     { label: 'Irrigation Recommended',      color: 'text-green-400',   bg: 'bg-green-500/10',  border: 'border-green-500/30',  icon: Droplets },
  'irrigate-short': { label: 'Short Irrigation Cycle Recommended', color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30', icon: Droplets },
  skip:         { label: 'No Irrigation Needed',         color: 'text-slate-300',   bg: 'bg-slate-800',     border: 'border-slate-700',     icon: CloudSun },
};

const WeatherPanel = () => {
  const [weather, setWeather] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/weather')
      .then(r => setWeather(r.data))
      .catch(e => {
        if (e.response?.data?.locationMissing) setMissing(true);
        else setError(e.response?.data?.message || 'Weather unavailable');
      });
  }, []);

  if (missing) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6 flex items-center gap-3">
        <MapPin className="w-5 h-5 text-green-400 flex-shrink-0" />
        <p className="text-sm text-slate-400">
          Set your farm location on the <span className="text-green-400 font-medium">Profile</span> page to unlock weather-based irrigation advice.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
        <p className="text-sm text-slate-500">{error}</p>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
        <p className="text-sm text-slate-400">Loading weather...</p>
      </div>
    );
  }

  const advice = weather.advice || {};
  const style = DECISION_STYLES[advice.decision] || DECISION_STYLES.skip;
  const AdviceIcon = style.icon;
  const nextRainHour = (weather.hourly || []).find(h => (h.rainProbability ?? 0) >= 50);

  return (
    <div className="mb-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Current conditions */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-green-400" />
            Farm Weather
          </h3>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {weather.location?.latitude?.toFixed(2)}, {weather.location?.longitude?.toFixed(2)}
          </span>
        </div>

        <div className="flex items-end gap-6">
          <div>
            <p className="text-4xl font-light text-white">
              {weather.current?.temperature !== undefined ? Math.round(weather.current.temperature) : '--'}°C
            </p>
            <p className="text-xs text-slate-400 mt-1">{weather.current?.description}</p>
          </div>
          <div className="space-y-2 pb-1">
            <p className="text-sm text-slate-300 flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-orange-400" />
              Feels-like trend: up to {advice.forecast?.maxTemp ?? '--'}°C today
            </p>
            <p className="text-sm text-slate-300 flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-cyan-400" />
              Humidity {weather.current?.humidity !== undefined ? Math.round(weather.current.humidity) : '--'}%
            </p>
            <p className="text-sm text-slate-300 flex items-center gap-1.5">
              <CloudRain className="w-4 h-4 text-blue-400" />
              {nextRainHour
                ? `Rain likely ~${new Date(nextRainHour.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${nextRainHour.rainProbability}%)`
                : 'No rain expected in next 12h'}
            </p>
          </div>
        </div>
      </div>

      {/* Irrigation advice */}
      <div className={`rounded-xl p-6 border ${style.bg} ${style.border}`}>
        <div className="flex items-center gap-2 mb-3">
          <AdviceIcon className={`w-5 h-5 ${style.color}`} />
          <h3 className={`text-sm font-bold ${style.color}`}>{style.label}</h3>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">{advice.reason}</p>
        {(advice.adjustments || []).map((note, i) => (
          <p key={i} className="text-xs text-slate-400 mt-2 leading-relaxed">• {note}</p>
        ))}
      </div>
    </div>
  );
};

export default WeatherPanel;
