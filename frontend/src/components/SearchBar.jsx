import { useState, useRef, useEffect } from 'react';
import { Search, MapPin, Loader2, X, Hash, Navigation } from 'lucide-react';
import { searchLocations } from '../services/api';

function classifyQuery(q) {
  const t = q.trim();
  const coord = t.match(/^(-?\d{1,3}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (coord) {
    const lat = parseFloat(coord[1]);
    const lon = parseFloat(coord[2]);
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return { type: 'coords', lat, lon };
    }
  }
  if (/^\d{3,10}$/.test(t) || /^[A-Z0-9]{2,10}(\s?[A-Z0-9]{1,4})?$/i.test(t)) {
    return { type: 'postal' };
  }
  return { type: 'name' };
}

export default function SearchBar({ onSelect, onUseLocation, loadingLocation }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState('');
  const boxRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const runSearch = async (val) => {
    const classified = classifyQuery(val);

    if (classified.type === 'coords') {
      const loc = {
        id: `coord-${classified.lat}-${classified.lon}`,
        name: `Pin (${classified.lat.toFixed(4)}, ${classified.lon.toFixed(4)})`,
        country: '',
        admin1: 'Coordinates',
        latitude: classified.lat,
        longitude: classified.lon,
        timezone: 'auto',
        precision: 'exact',
      };
      setResults([loc]);
      setOpen(true);
      setError('');
      setHint('Exact coordinates — small-area precision');
      setLoading(false);
      return;
    }

    setLoading(true);
    setHint(
      classified.type === 'postal'
        ? 'Resolving PIN / postal code…'
        : 'Searching cities & places…'
    );
    setError('');

    try {
      const res = await searchLocations(val.trim());
      const list = res.data || [];
      setResults(list);
      setOpen(true);
      if (list.length === 0) {
        setError(
          'No match. Try another city, PIN/ZIP (e.g. 110001), or coordinates (28.6139, 77.2090).'
        );
      } else {
        setHint(
          classified.type === 'postal'
            ? `${list.length} area(s) for this PIN / postal code`
            : `${list.length} location(s) found`
        );
      }
    } catch (err) {
      // 404 from API still carries message
      setError(err.message || 'Search failed');
      setResults([]);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setError('');
    setHint('');
    if (timer.current) clearTimeout(timer.current);

    if (val.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    timer.current = setTimeout(() => runSearch(val), 350);
  };

  const select = (loc) => {
    const label =
      loc.label ||
      (loc.precision === 'exact'
        ? loc.name
        : `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}${loc.country ? ', ' + loc.country : ''}`);
    setQuery(label);
    setOpen(false);
    onSelect?.(loc);
  };

  return (
    <div className="relative w-full max-w-2xl" ref={boxRef}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-violet-300" size={17} />
          <input
            type="text"
            value={query}
            onChange={handleChange}
            onFocus={() => (results.length > 0 || error) && setOpen(true)}
            placeholder="City, PIN / ZIP, landmark, or lat, lon…"
            className="input-field w-full pl-10 pr-10 py-3 rounded-xl text-sm placeholder:text-slate-500"
          />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-violet-300" size={17} />
          )}
          {query && !loading && (
            <button
              onClick={() => {
                setQuery('');
                setResults([]);
                setError('');
                setHint('');
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <button
          onClick={onUseLocation}
          disabled={loadingLocation}
          className="btn-primary flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium disabled:opacity-50"
          title="Use current GPS location"
        >
          {loadingLocation ? <Loader2 size={17} className="animate-spin" /> : <Navigation size={17} />}
          <span className="hidden sm:inline">My location</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-2">
        {[
          { icon: Hash, label: 'PIN / ZIP', example: '110001' },
          { icon: MapPin, label: 'Coords', example: '28.6139, 77.2090' },
        ].map(({ icon: Icon, label, example }) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              setQuery(example);
              runSearch(example);
            }}
            className="inline-flex items-center gap-1 text-[10px] px-2 py-1 rounded-md bg-white/[0.03] border border-slate-700/50 text-slate-500 hover:text-violet-200 hover:border-violet-400/30 transition"
          >
            <Icon size={10} /> {label}:{' '}
            <span className="font-mono text-slate-400">{example}</span>
          </button>
        ))}
      </div>

      {open && (results.length > 0 || error) && (
        <div className="absolute z-50 mt-2 w-full rounded-xl glass-strong shadow-2xl overflow-hidden panel-glow">
          {(hint || error) && (
            <div
              className={`px-4 py-2 text-[11px] border-b border-violet-400/10 ${
                error ? 'text-amber-300' : 'text-violet-300/80'
              }`}
            >
              {error || hint}
            </div>
          )}
          <ul className="max-h-72 overflow-y-auto">
            {results.map((loc) => (
              <li key={`${loc.id}-${loc.latitude}-${loc.longitude}`}>
                <button
                  onClick={() => select(loc)}
                  className="w-full text-left px-4 py-3 hover:bg-violet-500/5 transition flex items-start gap-3 border-b border-white/[0.03] last:border-0"
                >
                  <MapPin size={14} className="text-violet-300 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-sm font-medium text-slate-100">{loc.name}</span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      {loc.label ||
                        [loc.admin1, loc.country].filter(Boolean).join(', ') ||
                        'Precise point'}
                      {' · '}
                      <span className="font-mono text-slate-400">
                        {Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}
                      </span>
                      {loc.precision === 'postal' && (
                        <span className="ml-1.5 text-cyan-500/80">PIN area</span>
                      )}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
