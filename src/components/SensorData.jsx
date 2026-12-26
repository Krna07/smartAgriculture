import React, { useState, useEffect } from 'react';
import api from '../api';
import { Thermometer, Wind, Radio, AlertTriangle, X, Droplets, WifiOff, Settings, Check, Download } from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_API_URL || '';

const SensorData = ({ socket }) => {
  const [sensors, setSensors]           = useState([]);
  const [selectedSensor, setSelectedSensor] = useState(null);
  const [editingThreshold, setEditingThreshold] = useState(null); // sensorId
  const [thresholdInput, setThresholdInput]     = useState('');

  useEffect(() => {
    fetchSensors();

    socket.on('sensorUpdate', (sensor) => {
      setSensors(prev => {
        const existing = prev.find(s => s.sensorId === sensor.sensorId);
        return existing
          ? prev.map(s => s.sensorId === sensor.sensorId ? { ...s, ...sensor } : s)
          : [...prev, sensor];
      });
    });

    // Feature 1 — offline detection
    socket.on('sensorOffline', ({ sensorId }) => {
      setSensors(prev => prev.map(s => s.sensorId === sensorId ? { ...s, isActive: false } : s));
    });

    return () => {
      socket.off('sensorUpdate');
      socket.off('sensorOffline');
    };
  }, [socket]);

  const fetchSensors = async () => {
    try {
      const r = await api.get('/api/sensors');
      setSensors(r.data);
    } catch (err) {
      console.error('Error fetching sensors:', err);
    }
  };

  // Feature 4 — save threshold
  const saveThreshold = async (sensorId) => {
    const val = parseInt(thresholdInput);
    if (isNaN(val) || val < 0 || val > 100) return;
    try {
      const { data } = await api.patch(`/api/sensors/${sensorId}/threshold`, { threshold: val });
      setSensors(prev => prev.map(s => s.sensorId === sensorId ? { ...s, moistureThreshold: data.moistureThreshold } : s));
      setEditingThreshold(null);
    } catch (err) {
      console.error('Failed to save threshold:', err);
    }
  };

  const getStatusInfo = (moisture, threshold = 30) => {
    if (moisture < threshold)       return { text: 'Needs Water', color: 'text-red-600',    bgColor: 'bg-red-50' };
    if (moisture < threshold + 30)  return { text: 'Moderate',   color: 'text-yellow-600', bgColor: 'bg-yellow-50' };
    return                                 { text: 'Good',        color: 'text-green-600',  bgColor: 'bg-green-50' };
  };

  const getMoistureClass = (moisture, threshold = 30) => {
    if (moisture < threshold)       return 'progress-low';
    if (moisture < threshold + 30)  return 'progress-medium';
    return 'progress-high';
  };

  const SensorCard = ({ sensor }) => {
    const threshold = sensor.moistureThreshold ?? 30;
    const status    = getStatusInfo(sensor.soilMoisture, threshold);
    const isLow     = sensor.soilMoisture < threshold;
    const isOffline = !sensor.isActive;

    return (
      <div className={`sensor-card ${isLow ? 'low-moisture' : ''} ${isOffline ? 'opacity-70' : ''}`}
           onClick={() => setSelectedSensor(sensor)}>

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-800">{sensor.plantRow}</h3>
            <p className="text-sm text-gray-500">ID: {sensor.sensorId}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {sensor.isDemo
              ? <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Demo</span>
              : <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />Live
                </span>
            }
            <div className="flex items-center gap-1">
              {isOffline
                ? <><WifiOff className="w-3.5 h-3.5 text-red-500" /><span className="text-sm font-medium text-red-600">Offline</span></>
                : <><div className="status-indicator status-online" /><span className="text-sm font-medium text-green-600">Online</span></>
              }
            </div>
          </div>
        </div>

        {/* Soil Moisture */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Soil Moisture</span>
            <span className={`text-2xl font-bold ${status.color}`}>{sensor.soilMoisture}%</span>
          </div>
          <div className="progress-bar mb-2">
            <div className={`progress-fill ${getMoistureClass(sensor.soilMoisture, threshold)}`}
                 style={{ width: `${sensor.soilMoisture}%` }} />
          </div>
          <div className={`text-center py-2 px-3 rounded-lg ${status.bgColor}`}>
            <span className={`text-sm font-medium ${status.color}`}>Status: {status.text}</span>
          </div>
        </div>

        {/* Feature 4 — Threshold editor */}
        <div className="mb-4 flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2"
             onClick={e => e.stopPropagation()}>
          <span className="text-xs text-gray-600 font-medium">Alert threshold</span>
          {editingThreshold === sensor.sensorId ? (
            <div className="flex items-center gap-1">
              <input
                type="number" min="0" max="100"
                value={thresholdInput}
                onChange={e => setThresholdInput(e.target.value)}
                className="w-14 text-xs border border-gray-300 rounded px-1 py-0.5 text-center"
                autoFocus
              />
              <span className="text-xs text-gray-500">%</span>
              <button onClick={() => saveThreshold(sensor.sensorId)}
                className="p-1 bg-green-500 text-white rounded hover:bg-green-600">
                <Check className="w-3 h-3" />
              </button>
              <button onClick={() => setEditingThreshold(null)}
                className="p-1 bg-gray-200 text-gray-600 rounded hover:bg-gray-300">
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-orange-600">{threshold}%</span>
              <button onClick={() => { setEditingThreshold(sensor.sensorId); setThresholdInput(String(threshold)); }}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors">
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Metrics */}
        <div className="sensor-metrics mb-4">
          <div className="metric-item metric-item-blue text-center">
            <Thermometer className="w-6 h-6 text-blue-500 mx-auto mb-1" />
            <div className="text-lg font-bold text-blue-600">{sensor.temperature}°C</div>
            <div className="text-xs text-blue-500">Temperature</div>
          </div>
          <div className="metric-item metric-item-cyan text-center">
            <Wind className="w-6 h-6 text-cyan-500 mx-auto mb-1" />
            <div className="text-lg font-bold text-cyan-600">{sensor.humidity}%</div>
            <div className="text-xs text-cyan-500">Humidity</div>
          </div>
        </div>

        <div className="text-xs text-gray-500 text-center">
          Last updated: {new Date(sensor.lastUpdated).toLocaleString()}
        </div>

        {/* Feature 5 — CSV Export */}
        <a
          href={`${BACKEND_URL}/api/sensors/export/${sensor.sensorId}`}
          onClick={e => e.stopPropagation()}
          className="mt-3 flex items-center justify-center gap-1.5 w-full py-1.5 text-xs text-slate-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors border border-slate-200"
          download
        >
          <Download className="w-3.5 h-3.5" />
          Export last 7 days CSV
        </a>

        {isLow && (
          <div className="mt-4 p-3 rounded-xl text-center text-white" style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
            <div className="flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-medium">Low Moisture Alert!</span>
            </div>
            <p className="text-xs mt-1 opacity-90">Below threshold ({threshold}%) — consider irrigation</p>
          </div>
        )}

        {isOffline && (
          <div className="mt-4 p-3 rounded-xl text-center text-white bg-red-600">
            <div className="flex items-center justify-center gap-2">
              <WifiOff className="w-4 h-4" />
              <span className="font-medium">Sensor Offline</span>
            </div>
            <p className="text-xs mt-1 opacity-90">No data received for over 2 minutes</p>
          </div>
        )}
      </div>
    );
  };

  const SensorModal = ({ sensor, onClose }) => {
    if (!sensor) return null;
    return (
      <div className="fixed inset-0 flex items-center justify-center p-4"
           style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 50 }}>
        <div className="bg-white rounded-2xl p-6 w-full" style={{ maxWidth: '28rem' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-800">{sensor.plantRow}</h3>
            <button onClick={onClose}
              className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <h4 className="font-medium text-gray-700 mb-2">Sensor Details</h4>
              <div className="space-y-2 text-sm">
                {[
                  ['Sensor ID',   sensor.sensorId],
                  ['Type',        sensor.isDemo ? 'Demo (Simulated)' : 'Live Hardware'],
                  ['Status',      sensor.isActive ? 'Online' : 'Offline'],
                  ['Threshold',   `${sensor.moistureThreshold ?? 30}%`],
                  ['Last Update', new Date(sensor.lastUpdated).toLocaleString()],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-gray-600">{label}:</span>
                    <span className="font-medium">{value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3">
              <div className="metric-item metric-item-blue text-center">
                <Droplets className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                <div className="text-lg font-bold text-blue-600">{sensor.soilMoisture}%</div>
                <div className="text-xs text-blue-500">Moisture</div>
              </div>
              <div className="metric-item metric-item-red text-center">
                <Thermometer className="w-5 h-5 text-red-500 mx-auto mb-1" />
                <div className="text-lg font-bold text-red-600">{sensor.temperature}°C</div>
                <div className="text-xs text-red-500">Temperature</div>
              </div>
              <div className="metric-item metric-item-cyan text-center">
                <Wind className="w-5 h-5 text-cyan-500 mx-auto mb-1" />
                <div className="text-lg font-bold text-cyan-600">{sensor.humidity}%</div>
                <div className="text-xs text-cyan-500">Humidity</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-slate-800 mb-2">Sensor Monitoring</h1>
        <p className="text-slate-600">Real-time data from your IoT sensors</p>
      </div>

      {sensors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {sensors.map(s => <SensorCard key={s.sensorId} sensor={s} />)}
        </div>
      ) : (
        <div className="card text-center py-12">
          <Radio className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-800 mb-2">No Sensors Connected</h3>
          <p className="text-gray-600">Connect your ESP32 and run the serial bridge to see live data here.</p>
        </div>
      )}

      <SensorModal sensor={selectedSensor} onClose={() => setSelectedSensor(null)} />
    </div>
  );
};

export default SensorData;
