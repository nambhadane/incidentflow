import { Outlet } from 'react-router-dom';
import { Activity, Users, ChartNoAxesCombined } from 'lucide-react';
import Brand from '../components/Brand.jsx';

export default function AuthLayout() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[45%_1fr]">
      <aside className="brand-panel flex flex-col justify-between px-6 py-6 text-white lg:px-[5vw] lg:py-12">
        <Brand />
        <div className="hidden lg:block">
          <p className="mb-5 mt-12 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">Incident management</p>
          <p className="text-[clamp(3rem,5vw,5rem)] font-bold leading-[1.03] tracking-tight">
            Report.<br /> Investigate.<br /><span className="text-indigo-300">Resolve.</span>
          </p>
          <ul className="mt-9 space-y-4 text-slate-200">
            <li className="flex items-center gap-3"><Activity size={20} className="text-indigo-300" />Track incidents from alert to resolution.</li>
            <li className="flex items-center gap-3"><Users size={20} className="text-indigo-300" />Share investigation notes with your team.</li>
            <li className="flex items-center gap-3"><ChartNoAxesCombined size={20} className="text-indigo-300" />Review resolution times and trends.</li>
          </ul>
        </div>
        <svg aria-hidden="true" viewBox="0 0 420 140" className="mt-10 hidden w-full max-w-md lg:block">
          <defs>
            <pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="1" fill="#39446c" />
            </pattern>
          </defs>
          <rect width="420" height="140" fill="url(#grid)" />
          <path d="M0 77H91l14-21 14 35 14-14h42l21-63 28 112 21-70 14 21h112"
            fill="none" stroke="#928bff" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="371" cy="77" r="14" fill="#928bff" opacity=".25" />
          <circle cx="371" cy="77" r="6" fill="#bcb8ff" />
        </svg>
      </aside>
      <div className="flex min-w-0 items-center justify-center px-4 py-8 sm:px-8">
        <Outlet />
      </div>
    </main>
  );
}
