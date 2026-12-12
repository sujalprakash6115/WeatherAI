export default function About() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="hidden" />
          <span className="text-[10px] uppercase tracking-[0.25em] text-violet-300/80">About</span>
        </div>
        <h2 className="text-2xl font-semibold text-white">WeatherAI</h2>
        <p className="text-slate-500 text-sm mt-1">Weather intelligence for everyday decisions</p>
      </div>

      <section className="glass-strong rounded-2xl p-6 space-y-3 panel-glow">
        <h3 className="font-medium text-lg text-cyan-200">Developer</h3>
        <p className="text-slate-200 font-medium">Sujal Prakash</p>
        <p className="text-sm text-slate-400 leading-relaxed">
          Full-stack weather platform with live data, maps, air quality, search history (CRUD),
          exports, and an AI assistant grounded in real atmospheric conditions — not static demos.
        </p>
      </section>

      <section className="glass rounded-2xl p-6 space-y-3">
        <h3 className="font-medium text-lg">What WeatherAI does</h3>
        <ul className="text-sm text-slate-400 space-y-2 list-disc list-inside">
          <li>Search any place: city, landmark, <strong className="text-slate-300">PIN / ZIP</strong>, or exact coordinates</li>
          <li>Live current weather and 5-day forecast via Open-Meteo</li>
          <li>Air quality metrics and health-oriented guidance</li>
          <li>Interactive dark map with small-area zoom for pins</li>
          <li>Save, edit, delete history + JSON / CSV export</li>
          <li>AI assistant for clothing, travel, and outdoor advice</li>
        </ul>
      </section>

      <section className="glass rounded-2xl p-6 space-y-2">
        <h3 className="font-medium text-lg">Tech stack</h3>
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            'React + Vite',
            'Tailwind CSS',
            'Leaflet maps',
            'Recharts',
            'Node.js + Express',
            'MongoDB',
            'Open-Meteo',
            'OpenStreetMap Nominatim',
          ].map((t) => (
            <span
              key={t}
              className="px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-400/20 text-cyan-200/90"
            >
              {t}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
