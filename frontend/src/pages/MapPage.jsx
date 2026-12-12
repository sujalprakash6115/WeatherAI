import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useApp } from '../context/AppContext';
import SearchBar from '../components/SearchBar';
import { getCurrentWeather } from '../services/api';
import { Loader2, Layers } from 'lucide-react';

const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

const TILES = {
  default: {
    label: 'Default',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenStreetMap',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: 'Tiles &copy; Esri',
  },
  terrain: {
    label: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenTopoMap',
  },
};

function Recenter({ lat, lon, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lon != null) {
      map.setView([lat, lon], zoom || 11, { animate: true });
      setTimeout(() => map.invalidateSize(), 150);
    }
  }, [lat, lon, zoom, map]);
  return null;
}

function MapInvalidator() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 250);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
    };
  }, [map]);
  return null;
}

export default function MapPage() {
  const { selectedLocation, setSelectedLocation, setWeather, weather } = useApp();
  const [loc, setLoc] = useState(selectedLocation);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tileKey, setTileKey] = useState('default');

  const handleSelect = async (location) => {
    setLoc(location);
    setSelectedLocation(location);
    setLoading(true);
    setError('');
    try {
      const res = await getCurrentWeather(location.latitude, location.longitude);
      setWeather({ ...res.data, locationName: location.name, country: location.country });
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
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handleSelect({
          name: 'Current Location',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          precision: 'exact',
        });
      },
      () => {
        setLoading(false);
        setError('Unable to get your location');
      }
    );
  };

  const center = loc ? [loc.latitude, loc.longitude] : [20.5937, 78.9629];
  const zoom = loc?.precision === 'exact' || loc?.precision === 'postal' ? 13 : loc ? 10 : 5;
  const tile = TILES[tileKey] || TILES.default;
  const current = weather?.current;

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="live-dot" />
            <span className="text-[10px] uppercase tracking-[0.25em] text-violet-300/80">
              Interactive map
            </span>
          </div>
          <h2 className="text-2xl font-semibold text-white">Weather Map</h2>
          <p className="text-slate-500 text-sm mt-1">
            Default · Satellite · Terrain — free tiles, no API key
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Layers size={14} className="text-slate-500" />
          {Object.entries(TILES).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => setTileKey(key)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition ${
                tileKey === key
                  ? 'bg-violet-500/20 border-violet-400/40 text-violet-100'
                  : 'bg-white/[0.03] border-slate-700/50 text-slate-400 hover:border-cyan-500/30'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>
      </div>

      <SearchBar onSelect={handleSelect} onUseLocation={useMyLocation} loadingLocation={loading} />

      {error && (
        <div className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_240px] gap-4">
        <div
          className="glass-strong rounded-2xl overflow-hidden relative panel-glow"
          style={{ height: 500, minHeight: 500 }}
        >
          {loading && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <Loader2 className="animate-spin text-cyan-300" size={32} />
            </div>
          )}
          <MapContainer
            key={tileKey}
            center={center}
            zoom={zoom}
            style={{ height: '100%', width: '100%', background: '#020617' }}
            scrollWheelZoom
          >
            <TileLayer attribution={tile.attr} url={tile.url} maxZoom={18} />
            <MapInvalidator />
            {loc && (
              <>
                <Recenter lat={loc.latitude} lon={loc.longitude} zoom={zoom} />
                <Circle
                  center={[loc.latitude, loc.longitude]}
                  radius={loc.precision === 'exact' || loc.precision === 'postal' ? 1500 : 5000}
                  pathOptions={{
                    color: '#a78bfa',
                    fillColor: '#a78bfa',
                    fillOpacity: 0.12,
                    weight: 2,
                  }}
                />
                <Marker position={[loc.latitude, loc.longitude]}>
                  <Popup>
                    <strong>{loc.name}</strong>
                    <br />
                    <span style={{ fontFamily: 'monospace', fontSize: 11 }}>
                      {Number(loc.latitude).toFixed(5)}, {Number(loc.longitude).toFixed(5)}
                    </span>
                    {current && (
                      <>
                        <br />
                        {current.weatherDescription} · {Math.round(current.temperature)}°C
                      </>
                    )}
                  </Popup>
                </Marker>
              </>
            )}
          </MapContainer>
        </div>

        <div className="space-y-3">
          <div className="glass-strong rounded-2xl p-4 panel-glow">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">Selected</p>
            {loc ? (
              <>
                <p className="font-medium text-slate-100 text-sm leading-snug">{loc.name}</p>
                <p className="text-[11px] text-slate-500 mt-1 font-mono">
                  {Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}
                </p>
                {loc.country && (
                  <p className="text-[11px] text-violet-300/80 mt-1">{loc.country}</p>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500">Search a place to pin the map</p>
            )}
          </div>

          {current && (
            <div className="glass rounded-2xl p-4 space-y-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Live conditions</p>
              <div className="text-3xl font-semibold tabular-nums text-white">
                {Math.round(current.temperature)}°
                <span className="text-sm font-normal text-slate-400 ml-2">
                  {current.weatherDescription}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-black/30 px-2.5 py-2 border border-white/5">
                  <p className="text-slate-500">Humidity</p>
                  <p className="font-medium text-slate-200">{current.humidity}%</p>
                </div>
                <div className="rounded-lg bg-black/30 px-2.5 py-2 border border-white/5">
                  <p className="text-slate-500">Wind</p>
                  <p className="font-medium text-slate-200">{current.windSpeed} km/h</p>
                </div>
                <div className="rounded-lg bg-black/30 px-2.5 py-2 border border-white/5">
                  <p className="text-slate-500">Pressure</p>
                  <p className="font-medium text-slate-200">
                    {current.pressure ? Math.round(current.pressure) : '—'} hPa
                  </p>
                </div>
                <div className="rounded-lg bg-black/30 px-2.5 py-2 border border-white/5">
                  <p className="text-slate-500">UV</p>
                  <p className="font-medium text-slate-200">{current.uvIndex ?? '—'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
