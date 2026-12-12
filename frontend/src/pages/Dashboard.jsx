import { useMemo, useState } from 'react';
import {
  Droplets,
  Wind,
  Gauge,
  Sun,
  Save,
  Loader2,
  CloudRain,
  Sunrise,
  Sunset,
  Thermometer,
  X,
  CalendarDays,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import SearchBar from '../components/SearchBar';
import { useApp } from '../context/AppContext';
import { getCurrentWeather, createRecord } from '../services/api';
import { getWeatherIcon, formatTemp, windDirection } from '../utils/weather';

function moodClass(code, isDay) {
  if (code == null) return 'mood-default';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'mood-snow';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code))
    return 'mood-rain';
  if (code === 0 || code === 1) return isDay === false ? 'mood-night' : 'mood-sunny';
  if (code === 2 || code === 3) return 'mood-cloud';
  return 'mood-default';
}

function dayLabel(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === -1) return 'Yesterday';
  if (diff === 1) return 'Tomorrow';
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function Dashboard() {
  const {
    selectedLocation,
    setSelectedLocation,
    weather,
    setWeather,
    loading,
    setLoading,
    error,
    setError,
  } = useApp();
  const [locLoading, setLocLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [selectedDay, setSelectedDay] = useState(null); // daily object

  const loadWeather = async (loc) => {
    setLoading(true);
    setError(null);
    setSaveMsg('');
    setSelectedDay(null);
    try {
      const res = await getCurrentWeather(loc.latitude, loc.longitude, loc.timezone || 'auto');
      setWeather({
        ...res.data,
        locationName: loc.name,
        country: loc.country,
        admin1: loc.admin1,
      });
      setSelectedLocation(loc);
      // Default select today if present
      const days = res.data?.daily || [];
      const todayStr = new Date().toISOString().slice(0, 10);
      const today = days.find((d) => d.date === todayStr) || days[0] || null;
      setSelectedDay(today);
    } catch (err) {
      setError(err.message || 'Failed to load weather');
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported');
      return;
    }
    setLocLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await loadWeather({
          name: 'Current Location',
          country: '',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          timezone: 'auto',
          precision: 'exact',
        });
        setLocLoading(false);
      },
      (err) => {
        setLocLoading(false);
        setError(
          err.code === 1
            ? 'Location permission denied. Try a city or PIN instead.'
            : 'Unable to retrieve your location.'
        );
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const saveSearch = async () => {
    if (!selectedLocation || !weather) return;
    setSaving(true);
    setSaveMsg('');
    try {
      const today = new Date().toISOString().slice(0, 10);
      await createRecord({
        locationName: selectedLocation.name || weather.locationName || 'Unknown',
        country: selectedLocation.country || '',
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        startDate: selectedDay?.date || today,
        endDate: selectedDay?.date || today,
        notes: selectedDay ? `Day detail: ${selectedDay.date}` : 'Saved from home',
        fetchWeather: true,
      });
      setSaveMsg('Saved to history ✨');
    } catch (err) {
      setSaveMsg(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const current = weather?.current;
  const daily = weather?.daily || [];
  const hourly = weather?.hourly;

  // Hourly points for the selected day
  const dayHourly = useMemo(() => {
    if (!selectedDay?.date || !hourly?.time?.length) return [];
    const date = selectedDay.date;
    const points = [];
    for (let i = 0; i < hourly.time.length; i++) {
      if (String(hourly.time[i]).startsWith(date)) {
        points.push({
          time: String(hourly.time[i]).slice(11, 16),
          temp: hourly.temperature?.[i],
          rain: hourly.precipitationProbability?.[i],
          code: hourly.weatherCode?.[i],
          wind: hourly.windSpeed?.[i],
        });
      }
    }
    return points;
  }, [selectedDay, hourly]);

  const heroMood = moodClass(
    selectedDay?.weatherCode ?? current?.weatherCode,
    current?.isDay
  );

  const chartData =
    dayHourly.length > 0
      ? dayHourly.map((h) => ({ time: h.time, temp: h.temp }))
      : (hourly?.time || []).slice(0, 24).map((t, i) => ({
          time: String(t).slice(11, 16),
          temp: hourly.temperature?.[i],
        }));

  const isPastDay = (dateStr) => {
    const d = new Date(dateStr + 'T23:59:59');
    const now = new Date();
    return d < new Date(now.toDateString());
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">How's the sky?</h2>
          <p className="text-violet-300/70 text-sm mt-0.5">
            Tap any day for full details · includes previous days
          </p>
        </div>
        {weather && (
          <button
            onClick={saveSearch}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium disabled:opacity-50"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            Save place
          </button>
        )}
      </div>

      <SearchBar
        onSelect={loadWeather}
        onUseLocation={useMyLocation}
        loadingLocation={locLoading}
      />

      {saveMsg && (
        <div className="text-sm text-emerald-200 bg-emerald-500/15 border border-emerald-400/25 rounded-2xl px-4 py-2">
          {saveMsg}
        </div>
      )}
      {error && (
        <div className="text-sm text-amber-100 bg-amber-500/15 border border-amber-400/30 rounded-2xl px-4 py-3">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-20 text-violet-200 gap-3">
          <Loader2 className="animate-spin text-violet-300" size={28} />
          Fetching the sky…
        </div>
      )}

      {!loading && current && (
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-4">
          {/* HERO — reflects selected day */}
          <section
            className={`weather-bubble relative overflow-hidden ${heroMood} sparkle-bg p-6 md:p-8 min-h-[280px] flex flex-col justify-between`}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <p className="text-white/80 text-xs font-medium tracking-wide uppercase">
                  {weather.locationName}
                  {weather.country ? ` · ${weather.country}` : ''}
                </p>
                {selectedDay && (
                  <span className="inline-flex items-center gap-1 text-[11px] bg-white/15 border border-white/20 rounded-full px-2.5 py-1 text-white/90">
                    <CalendarDays size={12} />
                    {dayLabel(selectedDay.date)}
                    {isPastDay(selectedDay.date) && ' · past'}
                  </span>
                )}
              </div>
              <div className="flex items-end gap-4 mt-4">
                <p className="text-7xl md:text-8xl font-bold text-white tracking-tighter drop-shadow-lg">
                  {selectedDay
                    ? Math.round(
                        (selectedDay.tempMax + selectedDay.tempMin) / 2 ||
                          selectedDay.tempMax ||
                          current.temperature
                      )
                    : Math.round(current.temperature)}
                  °
                </p>
                <div className="pb-2">
                  {getWeatherIcon(
                    selectedDay?.weatherCode ?? current.weatherCode,
                    48,
                    'text-white drop-shadow'
                  )}
                  <p className="text-white/90 text-sm mt-1 font-medium">
                    {selectedDay?.weatherDescription || current.weatherDescription}
                  </p>
                </div>
              </div>
              <p className="text-white/70 text-sm mt-2">
                {selectedDay ? (
                  <>
                    High {formatTemp(selectedDay.tempMax)} · Low {formatTemp(selectedDay.tempMin)}
                  </>
                ) : (
                  <>Feels like {formatTemp(current.feelsLike)}</>
                )}
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-3 gap-2 mt-6">
              <div className="metric-pill px-3 py-2.5 text-center">
                <CloudRain size={14} className="mx-auto text-white/80 mb-0.5" />
                <p className="text-[10px] text-white/60">Rain chance</p>
                <p className="text-sm font-semibold text-white">
                  {selectedDay?.precipitationProbability ?? '—'}%
                </p>
              </div>
              <div className="metric-pill px-3 py-2.5 text-center">
                <Wind size={14} className="mx-auto text-white/80 mb-0.5" />
                <p className="text-[10px] text-white/60">Wind max</p>
                <p className="text-sm font-semibold text-white">
                  {selectedDay?.windSpeedMax ?? current.windSpeed ?? '—'} km/h
                </p>
              </div>
              <div className="metric-pill px-3 py-2.5 text-center">
                <Sun size={14} className="mx-auto text-white/80 mb-0.5" />
                <p className="text-[10px] text-white/60">UV max</p>
                <p className="text-sm font-semibold text-white">
                  {selectedDay?.uvIndexMax ?? current.uvIndex ?? '—'}
                </p>
              </div>
            </div>
          </section>

          {/* Selected day detail panel */}
          <section className="glass-strong rounded-[1.5rem] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-white text-sm">
                {selectedDay ? dayLabel(selectedDay.date) + ' details' : "Today's highlights"}
              </h3>
              {selectedDay && (
                <button
                  onClick={() => {
                    const todayStr = new Date().toISOString().slice(0, 10);
                    const today = daily.find((d) => d.date === todayStr) || daily[0];
                    setSelectedDay(today || null);
                  }}
                  className="text-[11px] text-violet-200 hover:text-white flex items-center gap-1"
                >
                  Reset to today
                </button>
              )}
            </div>

            {selectedDay ? (
              <div className="grid grid-cols-2 gap-3">
                <Highlight
                  icon={<Thermometer size={16} className="text-pink-300" />}
                  label="High / Low"
                  value={`${formatTemp(selectedDay.tempMax)} / ${formatTemp(selectedDay.tempMin)}`}
                />
                <Highlight
                  icon={<CloudRain size={16} className="text-sky-300" />}
                  label="Precip sum"
                  value={`${selectedDay.precipitationSum ?? 0} mm`}
                />
                <Highlight
                  icon={<Sunrise size={16} className="text-amber-300" />}
                  label="Sunrise"
                  value={selectedDay.sunrise?.slice(11, 16) || '—'}
                />
                <Highlight
                  icon={<Sunset size={16} className="text-orange-300" />}
                  label="Sunset"
                  value={selectedDay.sunset?.slice(11, 16) || '—'}
                />
                <Highlight
                  icon={<Wind size={16} className="text-violet-300" />}
                  label="Wind max"
                  value={`${selectedDay.windSpeedMax ?? '—'} km/h`}
                />
                <Highlight
                  icon={<Sun size={16} className="text-yellow-300" />}
                  label="UV index max"
                  value={`${selectedDay.uvIndexMax ?? '—'}`}
                />
              </div>
            ) : (
              <p className="text-sm text-violet-200/60">Select a day below</p>
            )}

            {dayHourly.length > 0 && (
              <div>
                <p className="text-xs text-violet-300/80 mb-2">Hourly for this day</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {dayHourly.filter((_, i) => i % 2 === 0).slice(0, 8).map((h) => (
                    <div
                      key={h.time}
                      className="shrink-0 w-14 rounded-2xl bg-white/10 border border-white/10 py-2.5 text-center"
                    >
                      <p className="text-[10px] text-violet-200/70">{h.time}</p>
                      <div className="flex justify-center my-0.5">
                        {getWeatherIcon(h.code, 16, 'text-violet-100')}
                      </div>
                      <p className="text-sm font-bold text-white">
                        {h.temp != null ? `${Math.round(h.temp)}°` : '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Clickable day strip (includes previous days) */}
      {!loading && daily.length > 0 && (
        <section>
          <h3 className="font-semibold text-white text-sm mb-3">
            Pick a day <span className="text-violet-300/60 font-normal">(tap for full data)</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {daily.map((d) => {
              const active = selectedDay?.date === d.date;
              const past = isPastDay(d.date);
              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={`weather-bubble p-4 text-center text-left transition ring-offset-2 ring-offset-transparent ${
                    active
                      ? 'mood-cloud ring-2 ring-violet-300/80 scale-[1.02]'
                      : past
                        ? 'glass opacity-90 hover:opacity-100'
                        : 'glass hover:bg-white/10'
                  }`}
                >
                  <p className="text-[11px] text-white/70 font-medium mb-1">
                    {dayLabel(d.date)}
                    {past && (
                      <span className="ml-1 text-[9px] text-violet-200/60">past</span>
                    )}
                  </p>
                  <div className="flex justify-center mb-2">
                    {getWeatherIcon(d.weatherCode, 28, 'text-white')}
                  </div>
                  <p className="text-base font-bold text-white text-center">
                    {formatTemp(d.tempMax)}
                  </p>
                  <p className="text-xs text-white/55 text-center">{formatTemp(d.tempMin)}</p>
                  <p className="text-[10px] text-sky-200/80 mt-1 text-center">
                    Rain {d.precipitationProbability ?? 0}%
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {!loading && chartData.length > 0 && (
        <section className="glass rounded-[1.5rem] p-5">
          <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2">
            <Thermometer size={16} className="text-pink-300" />
            {selectedDay ? `${dayLabel(selectedDay.date)} temperature` : 'Temperature trend'}
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="playTemp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" tick={{ fill: '#c4b5fd', fontSize: 11 }} interval={2} />
                <YAxis tick={{ fill: '#c4b5fd', fontSize: 11 }} unit="°" width={35} />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(45,27,78,0.95)',
                    border: '1px solid rgba(167,139,250,0.35)',
                    borderRadius: 14,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="temp"
                  stroke="#c4b5fd"
                  fill="url(#playTemp)"
                  strokeWidth={2.5}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {!loading && !current && !error && (
        <div className="text-center py-16 glass rounded-[1.5rem]">
          <p className="text-2xl mb-2">🌤️</p>
          <p className="text-white font-medium">Search a city or PIN to begin</p>
          <p className="text-violet-300/60 text-sm mt-1">
            Then tap any day — including previous days — for full details
          </p>
        </div>
      )}
    </div>
  );
}

function Highlight({ icon, label, value }) {
  return (
    <div className="rounded-2xl bg-white/8 border border-white/10 px-3 py-3">
      <div className="flex items-center gap-1.5 text-violet-200/70 text-[11px] mb-1">
        {icon}
        {label}
      </div>
      <p className="text-sm font-semibold text-white">{value}</p>
    </div>
  );
}
