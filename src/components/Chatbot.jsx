import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';
import api from '../api';

const SUGGESTIONS = [
  'Show all sensors',
  'Main Sensor status',
  'Which sensor needs water?',
  'Start irrigation',
  'Help',
];

const processMessage = async (input, sensors) => {
  const msg = input.toLowerCase().trim();

  // Help
  if (msg.includes('help') || msg === 'hi' || msg === 'hello') {
    return `Hi! I can help you with your farm sensors. Try asking:\n• "Show all sensors"\n• "Main Sensor status"\n• "Which sensor needs water?"\n• "Temperature of [sensor name]"\n• "Humidity of [sensor name]"`;
  }

  // Show all sensors
  if (msg.includes('all sensor') || msg.includes('show sensor') || msg.includes('list sensor')) {
    if (!sensors.length) return 'No sensors connected yet.';
    return sensors.map(s =>
      `📡 ${s.plantRow}\n  Moisture: ${s.soilMoisture}% | Temp: ${s.temperature}°C | Humidity: ${s.humidity}%`
    ).join('\n\n');
  }

  // Which needs water
  if (msg.includes('need water') || msg.includes('needs water') || msg.includes('low moisture') || msg.includes('dry') || msg.includes('which sensor')) {
    const dry = sensors.filter(s => s.soilMoisture < 30);
    if (!dry.length) return '✅ All sensors have adequate moisture levels.';
    return `⚠️ These sensors need water:\n${dry.map(s => `• ${s.plantRow} (${s.soilMoisture}%)`).join('\n')}`;
  }

  // Average / summary
  if (msg.includes('average') || msg.includes('summary') || msg.includes('overview')) {
    if (!sensors.length) return 'No sensor data available.';
    const avgM = Math.round(sensors.reduce((a, s) => a + s.soilMoisture, 0) / sensors.length);
    const avgT = (sensors.reduce((a, s) => a + s.temperature, 0) / sensors.length).toFixed(1);
    const avgH = Math.round(sensors.reduce((a, s) => a + s.humidity, 0) / sensors.length);
    return `📊 Farm Summary\n  Avg Moisture: ${avgM}%\n  Avg Temperature: ${avgT}°C\n  Avg Humidity: ${avgH}%\n  Active Sensors: ${sensors.filter(s => s.isActive).length}/${sensors.length}`;
  }

  // Specific sensor lookup — match by plantRow name
  const matched = sensors.find(s =>
    msg.includes(s.plantRow.toLowerCase()) ||
    msg.includes(s.sensorId.toLowerCase())
  );

  if (matched) {
    const status = matched.soilMoisture < 30 ? '⚠️ Needs Water' : matched.soilMoisture < 60 ? '🟡 Moderate' : '✅ Good';
    // What aspect are they asking about?
    if (msg.includes('temperature') || msg.includes('temp')) {
      return `🌡️ ${matched.plantRow} temperature is ${matched.temperature}°C`;
    }
    if (msg.includes('humidity')) {
      return `💧 ${matched.plantRow} humidity is ${matched.humidity}%`;
    }
    if (msg.includes('moisture') || msg.includes('water')) {
      return `🌱 ${matched.plantRow} soil moisture is ${matched.soilMoisture}% — ${status}`;
    }
    // Full status
    return `📡 ${matched.plantRow}\n  Soil Moisture: ${matched.soilMoisture}% — ${status}\n  Temperature: ${matched.temperature}°C\n  Humidity: ${matched.humidity}%\n  Last updated: ${new Date(matched.lastUpdated).toLocaleTimeString()}`;
  }

  // Irrigation status
  if (msg.includes('irrigation') || msg.includes('irrigat')) {
    return `Go to the Irrigation tab to start or check irrigation cycles.`;
  }

  return `I didn't understand that. Type "help" to see what I can do.`;
};

const Chatbot = ({ sensors = [] }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Hi! I\'m your farm assistant. Ask me about your sensors or type "help".' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text) => {
    const msg = text || input;
    if (!msg.trim()) return;
    setInput('');
    setMessages(prev => [...prev, { from: 'user', text: msg }]);
    setLoading(true);
    const reply = await processMessage(msg, sensors);
    setMessages(prev => [...prev, { from: 'bot', text: reply }]);
    setLoading(false);
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-12 h-12 bg-green-500 hover:bg-green-400 rounded-full flex items-center justify-center shadow-lg transition-colors"
      >
        {open ? <X className="w-5 h-5 text-white" /> : <MessageCircle className="w-5 h-5 text-white" />}
      </button>

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-36 right-4 md:bottom-20 md:right-6 z-50 w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{ height: '420px' }}>

          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 bg-slate-800 border-b border-slate-700">
            <div className="w-7 h-7 bg-green-500 rounded-full flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-semibold">Farm Assistant</p>
              <p className="text-green-400 text-xs">Online</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.from === 'bot' && (
                  <div className="w-6 h-6 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-3 h-3 text-green-400" />
                  </div>
                )}
                <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs whitespace-pre-wrap ${
                  m.from === 'user'
                    ? 'bg-green-500 text-white rounded-br-none'
                    : 'bg-slate-800 text-slate-200 rounded-bl-none'
                }`}>
                  {m.text}
                </div>
                {m.from === 'user' && (
                  <div className="w-6 h-6 bg-slate-700 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <User className="w-3 h-3 text-slate-300" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2">
                <div className="w-6 h-6 bg-green-500/20 rounded-full flex items-center justify-center">
                  <Bot className="w-3 h-3 text-green-400" />
                </div>
                <div className="bg-slate-800 px-3 py-2 rounded-xl rounded-bl-none">
                  <span className="text-slate-400 text-xs">typing...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          <div className="px-3 py-1 flex gap-1 overflow-x-auto">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)}
                className="text-xs px-2 py-1 bg-slate-800 text-slate-300 rounded-full whitespace-nowrap hover:bg-slate-700 transition-colors flex-shrink-0">
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="flex gap-2 p-3 border-t border-slate-700">
            <input
              className="flex-1 bg-slate-800 text-white text-xs rounded-xl px-3 py-2 outline-none border border-slate-700 focus:border-green-500"
              placeholder="Ask about your farm..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
            />
            <button onClick={() => send()} className="w-8 h-8 bg-green-500 rounded-xl flex items-center justify-center hover:bg-green-400 transition-colors">
              <Send className="w-3.5 h-3.5 text-white" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;
