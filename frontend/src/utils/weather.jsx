import {
  Sun,
  Cloud,
  CloudSun,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Cloudy,
} from 'lucide-react';

export function getWeatherIcon(code, size = 28, className = '') {
  const props = { size, className: className || 'text-sky-300' };
  if (code === 0) return <Sun {...props} className={className || 'text-amber-300'} />;
  if (code === 1 || code === 2) return <CloudSun {...props} />;
  if (code === 3) return <Cloud {...props} />;
  if (code === 45 || code === 48) return <CloudFog {...props} />;
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle {...props} />;
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return <CloudRain {...props} className={className || 'text-blue-300'} />;
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return <CloudSnow {...props} className={className || 'text-sky-100'} />;
  if ([95, 96, 99].includes(code))
    return <CloudLightning {...props} className={className || 'text-yellow-300'} />;
  return <Cloudy {...props} />;
}

export function formatTemp(t, unit = 'C') {
  if (t == null || Number.isNaN(t)) return '—';
  return `${Math.round(t)}°${unit}`;
}

export function aqiLabel(aqi, scale = 'us') {
  if (aqi == null) return { label: 'N/A', color: 'text-slate-400' };
  if (scale === 'us') {
    if (aqi <= 50) return { label: 'Good', color: 'text-emerald-400' };
    if (aqi <= 100) return { label: 'Moderate', color: 'text-yellow-400' };
    if (aqi <= 150) return { label: 'Unhealthy for Sensitive', color: 'text-orange-400' };
    if (aqi <= 200) return { label: 'Unhealthy', color: 'text-red-400' };
    if (aqi <= 300) return { label: 'Very Unhealthy', color: 'text-purple-400' };
    return { label: 'Hazardous', color: 'text-rose-500' };
  }
  // European
  if (aqi <= 20) return { label: 'Good', color: 'text-emerald-400' };
  if (aqi <= 40) return { label: 'Fair', color: 'text-lime-400' };
  if (aqi <= 60) return { label: 'Moderate', color: 'text-yellow-400' };
  if (aqi <= 80) return { label: 'Poor', color: 'text-orange-400' };
  if (aqi <= 100) return { label: 'Very Poor', color: 'text-red-400' };
  return { label: 'Extremely Poor', color: 'text-rose-500' };
}

export function windDirection(deg) {
  if (deg == null) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}
