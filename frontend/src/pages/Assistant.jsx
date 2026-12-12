import { useState } from 'react';
import { MessageSquare, Send, Loader2, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { askAssistant } from '../services/api';
import SearchBar from '../components/SearchBar';
import { getCurrentWeather } from '../services/api';

const SUGGESTIONS = [
  'What should I wear today?',
  'Should I carry an umbrella?',
  'Is it good for outdoor activities?',
  'Any precautions for the heat?',
  'Is tomorrow suitable for travelling?',
];

export default function Assistant() {
  const { selectedLocation, setSelectedLocation, weather, setWeather } = useApp();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locLoading, setLocLoading] = useState(false);

  const ensureLocation = async (loc) => {
    setSelectedLocation(loc);
    if (!weather || weather.latitude !== loc.latitude) {
      try {
        const res = await getCurrentWeather(loc.latitude, loc.longitude);
        setWeather({ ...res.data, locationName: loc.name, country: loc.country });
      } catch {
        /* non-blocking */
      }
    }
  };

  const ask = async (q) => {
    const text = (q || question).trim();
    if (text.length < 3) {
      setError('Please enter a longer question');
      return;
    }
    if (!selectedLocation && !weather) {
      setError('Select a location first so the AI can use real weather data.');
      return;
    }
    setLoading(true);
    setError('');
    setAnswer(null);
    try {
      const lat = selectedLocation?.latitude ?? weather?.latitude;
      const lon = selectedLocation?.longitude ?? weather?.longitude;
      const res = await askAssistant({
        question: text,
        lat,
        lon,
        locationName: selectedLocation?.name || weather?.locationName,
      });
      setAnswer(res.data);
      setQuestion('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await ensureLocation({
          name: 'Current Location',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocLoading(false);
      },
      () => {
        setLocLoading(false);
        setError('Location permission denied');
      }
    );
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Sparkles className="text-indigo-300" /> AI Weather Assistant
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Recommendations grounded in live weather data for your location
        </p>
      </div>

      <SearchBar
        onSelect={ensureLocation}
        onUseLocation={useMyLocation}
        loadingLocation={locLoading}
      />

      {(selectedLocation || weather) && (
        <p className="text-xs text-slate-400">
          Context: {selectedLocation?.name || weather?.locationName || 'Selected location'}
          {weather?.current &&
            ` · ${weather.current.weatherDescription}, ${Math.round(weather.current.temperature)}°C`}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="text-xs px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 border border-slate-600/40"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask()}
          placeholder="Ask about clothing, travel, outdoor plans..."
          className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-slate-600/40 focus:border-indigo-500/50 focus:outline-none text-sm"
        />
        <button
          onClick={() => ask()}
          disabled={loading}
          className="px-4 py-3 rounded-xl bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/35 disabled:opacity-50"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </div>

      {error && (
        <div className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {answer && (
        <div className="glass rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-indigo-300 text-sm">
            <MessageSquare size={16} />
            Assistant
            <span className="text-xs text-slate-500 ml-auto">source: {answer.source}</span>
          </div>
          <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{answer.answer}</p>
          {answer.warning && (
            <p className="text-xs text-amber-300/80">{answer.warning}</p>
          )}
        </div>
      )}
    </div>
  );
}
