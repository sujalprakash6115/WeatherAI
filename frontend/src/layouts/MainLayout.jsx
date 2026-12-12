import { NavLink, Outlet } from 'react-router-dom';
import {
  CloudSun,
  History,
  Map,
  MessageSquare,
  Wind,
  Info,
  LayoutDashboard,
} from 'lucide-react';

const links = [
  { to: '/', label: 'Home', icon: LayoutDashboard },
  { to: '/air-quality', label: 'Air Quality', icon: Wind },
  { to: '/map', label: 'Map', icon: Map },
  { to: '/history', label: 'History', icon: History },
  { to: '/assistant', label: 'AI Chat', icon: MessageSquare },
  { to: '/about', label: 'About', icon: Info },
];

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="w-full md:w-[240px] shrink-0 md:min-h-screen border-b md:border-b-0 md:border-r border-white/10 relative">
        <div className="p-5 flex items-center gap-3">
          <div
            className="h-11 w-11 rounded-2xl flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #a78bfa, #38bdf8)',
              boxShadow: '0 8px 24px rgba(139,92,246,0.45)',
            }}
          >
            <CloudSun className="text-white" size={22} />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-white">WeatherAI</h1>
            <p className="text-[11px] text-violet-300/80">Your sky companion</p>
          </div>
        </div>

        <nav className="px-3 pb-4 flex md:flex-col gap-1.5 overflow-x-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-medium transition whitespace-nowrap ${
                  isActive
                    ? 'nav-active'
                    : 'text-violet-200/70 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              <Icon size={18} strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 pb-5 mt-auto hidden md:block">
          <div className="rounded-2xl p-3 text-[11px] text-violet-200/70 leading-relaxed border border-white/10 bg-white/5">
            Search any city, PIN code, or use GPS for live weather magic ✨
          </div>
          <p className="text-[10px] text-violet-400/50 text-center mt-3">
            Built by Sujal Prakash
          </p>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-7 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
