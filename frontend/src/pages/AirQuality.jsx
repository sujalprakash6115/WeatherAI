import { useEffect, useState } from 'react';
import { Loader2, Wind } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAirQuality } from '../services/api';
import { aqiLabel } from '../utils/weather';
import SearchBar from '../components/SearchBar';
import { getCurrentWeather } from '../services/api';

export default function AirQuality() {
  const { selectedLocation, setSelectedLocation, setWeather } = useApp();
  const [aq, setAq] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locLoading, setLocLoading] = useState(false);

  const load = async (loc) => {
    setLoading(true);
    setError('');
    try {
      const [aqRes, wRes] = await Promise.all([
        getAirQuality(loc.latitude, loc.longitude),
        getCurrentWeather(loc.latitude, loc.longitude).catch(() => null),
      ]);
      setAq(aqRes.data);
      setSelectedLocation(loc);
      if (wRes) setWeather({ ...wRes.data, locationName: loc.name, country: loc.country });
    } catch (err) {
      setError(err.message);
      setAq(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLocation && !aq) {
      load(selectedLocation);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await load({
          name: 'Current Location',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setLocLoading(false);
      },
      () => {
        setLocLoading(false);
        setError('Location permission denied or unavailable');
      }
    );
  };

  const us = aqiLabel(aq?.usAqi, 'us');
  const eu = aqiLabel(aq?.europeanAqi, 'eu');

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-semibold flex items-center gap-2">
          <Wind className="text-sky-300" /> Air Quality
        </h2>
        <p className="text-slate-400 text-sm mt-1">Live AQI, particulates and health guidance</p>
      </div>

      <SearchBar onSelect={load} onUseLocation={useMyLocation} loadingLocation={locLoading} />

      {error && (
        <div className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="animate-spin" /> Loading air quality...
        </div>
      )}

      {!loading && aq && (
        <div className="space-y-4">
          <div className="glass rounded-2xl p-6 grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-400">US AQI</p>
              <p className={`text-3xl font-semibold ${us.color}`}>{aq.usAqi ?? '—'}</p>
              <p className={`text-sm ${us.color}`}>{us.label}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">European AQI</p>
              <p className={`text-3xl font-semibold ${eu.color}`}>{aq.europeanAqi ?? '—'}</p>
              <p className={`text-sm ${eu.color}`}>{eu.label}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <Metric label="PM2.5" value={aq.pm25} unit="µg/m³" />
            <Metric label="PM10" value={aq.pm10} unit="µg/m³" />
            <Metric label="Ozone" value={aq.ozone} unit="µg/m³" />
            <Metric label="NO₂" value={aq.nitrogenDioxide} unit="µg/m³" />
            <Metric label="SO₂" value={aq.sulphurDioxide} unit="µg/m³" />
            <Metric label="CO" value={aq.carbonMonoxide} unit="µg/m³" />
          </div>

          <div className="glass rounded-xl p-4 text-sm text-slate-300 leading-relaxed">
            <p className="font-medium text-slate-200 mb-1">General guidance</p>
            {aq.usAqi == null && 'Air quality data unavailable for this location.'}
            {aq.usAqi <= 50 && 'Air quality is good. Ideal for outdoor activities.'}
            {aq.usAqi > 50 && aq.usAqi <= 100 && 'Moderate. Sensitive individuals should consider limiting prolonged outdoor exertion.'}
            {aq.usAqi > 100 && aq.usAqi <= 150 && 'Unhealthy for sensitive groups. Children, elderly and people with respiratory issues should reduce outdoor activity.'}
            {aq.usAqi > 150 && 'Unhealthy conditions. Limit outdoor exposure, consider a mask, and keep indoor air clean if possible.'}
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, unit }) {
  return (
    <div className="glass rounded-xl px-4 py-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-lg font-medium">
        {value != null ? Number(value).toFixed(1) : '—'}{' '}
        <span className="text-xs text-slate-500">{unit}</span>
      </p>
    </div>
  );
}
