import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Layers3, UserRoundCheck, Boxes, ChartNoAxesCombined, LogOut, UserRound,
  Menu, X, PanelLeft, ChevronRight, CalendarDays } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';
import Brand from '../components/Brand.jsx';
import { Avatar } from '../components/common/UI.jsx';

const groups = [
  ['Workspace', [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['Incidents', '/incidents', Layers3],
    ['My Incidents', '/my-incidents', UserRoundCheck],
    ['Services', '/services', Boxes],
  ]],
  ['Insights', [['Analytics', '/analytics', ChartNoAxesCombined]]],
];

function Sidebar({ compact, close }) {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await logout();
      toast.success('Signed out');
    } catch {
      toast.error('Could not sign out. Check your connection and retry.');
      setBusy(false);
    }
  }
  function nav([label, to, Icon]) {
    return <NavLink key={to} to={to} title={label} aria-label={label} onClick={close}
      className={({ isActive }) => 'nav-link ' + (isActive ? 'selected ' : '') + (compact ? 'justify-center' : '')}>
      <Icon size={18} />{!compact && label}
    </NavLink>;
  }
  return <div className="flex h-full flex-col overflow-y-auto bg-slate-900 px-3.5 py-5 text-white">
    <div className="mb-10 flex items-center justify-between px-1.5">
      {compact ? <img src="/pulse.svg" alt="IncidentFlow" width="38" /> : <Brand />}
      {close && <button className="grid size-10 place-items-center rounded-lg hover:bg-slate-800" aria-label="Close navigation" onClick={close}><X size={20} /></button>}
    </div>
    <nav className="space-y-9">
      {groups.map(([title, links]) => <div key={title} className="space-y-1.5">
        {!compact && <p className="mb-3 px-3 text-[11px] font-semibold tracking-[.14em] text-slate-400 uppercase">{title}</p>}
        {links.map(nav)}
      </div>)}
    </nav>
    <div className="mt-auto pt-12">
      <div className="space-y-1 border-t border-slate-700/80 pt-4">
        {nav(['Profile', '/profile', UserRound])}
        <button title="Logout" aria-label="Logout" className={'nav-link w-full ' + (compact ? 'justify-center' : '')} disabled={busy} onClick={signOut}>
          <LogOut size={18} />{!compact && 'Logout'}
        </button>
      </div>
    </div>
  </div>;
}

export default function DashboardLayout() {
  const { user, expireSession } = useAuth();
  const { pathname } = useLocation();
  const [today] = useState(() => new Date());
  const drawer = useRef(null);
  const [compact, setCompact] = useState(false);
  const page = groups.flatMap(([, links]) => links).find(([, to]) => pathname.startsWith(to))?.[0] ?? 'Profile';
  useEffect(() => {
    document.title = page + ' | IncidentFlow';
    window.scrollTo(0, 0);
    drawer.current.close();
  }, [pathname, page]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeDrawer = () => drawer.current?.close();
    desktop.addEventListener('change', closeDrawer);
    return () => desktop.removeEventListener('change', closeDrawer);
  }, []);

  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, error => {
      if (error.response?.status === 401) expireSession();
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(interceptor);
  }, [expireSession]);

  return <div className={compact ? 'lg:pl-20' : 'lg:pl-60'}>
    <aside className={'fixed inset-y-0 left-0 z-30 hidden lg:block ' + (compact ? 'w-20' : 'w-60')}><Sidebar compact={compact} /></aside>
    <dialog ref={drawer} aria-label="Navigation" className="m-0 h-dvh max-h-dvh w-72 max-w-[90vw] backdrop:bg-slate-950/50"
      onClick={event => { if (event.target === drawer.current) drawer.current.close(); }}>
      <Sidebar close={() => drawer.current.close()} />
    </dialog>
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-7 xl:px-9">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <button aria-haspopup="dialog" aria-label="Open navigation" className="icon-btn lg:hidden!" onClick={() => drawer.current.showModal()}><Menu size={20} /></button>
        <button aria-expanded={!compact} aria-label="Toggle sidebar" className="icon-btn hidden! lg:inline-flex!" onClick={() => setCompact(!compact)}><PanelLeft size={18} /></button>
        <span className="ml-1 hidden font-normal text-slate-500 sm:inline">Workspace</span>
        <ChevronRight className="hidden text-slate-400 sm:block" size={15} />{page}
      </div>
      <div className="flex items-center gap-5">
        <div className="hidden items-center gap-2 border-r border-slate-200 py-1 pr-5 text-sm text-slate-600 md:flex">
          <CalendarDays size={16} />{today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
        <Link to="/profile" aria-label="View profile" className="flex items-center gap-2.5">
          <Avatar name={user.name} />
          <div className="hidden sm:block"><p className="max-w-44 truncate text-sm font-semibold">{user.name}</p><p className="text-xs text-slate-500 capitalize">{user.role}</p></div>
        </Link>
      </div>
    </header>
    <main className="mx-auto max-w-[1560px] space-y-6 p-4 text-sm sm:p-7 xl:px-9 xl:py-8"><Outlet /></main>
  </div>;
}
