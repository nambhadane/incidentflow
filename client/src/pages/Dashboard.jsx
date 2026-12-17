import { useState } from 'react';
import { LogOut, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import Brand from '../components/Brand.jsx';
import ConnectionStatus from '../components/ConnectionStatus.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function Dashboard() {
  const { user, logout } = useAuth();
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

  return (
    <>
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <Brand />
          <button className="flex items-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold hover:bg-slate-800"
            disabled={busy} onClick={signOut}>
            <LogOut size={16} aria-hidden="true" /> {busy ? 'Signing out…' : 'Logout'}
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 py-14 sm:py-24">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-700">
          <ShieldCheck size={18} aria-hidden="true" /> Signed in
        </p>
        <h1 className="text-3xl font-bold tracking-tight wrap-anywhere sm:text-4xl">Welcome, {user.name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="wrap-anywhere text-slate-600">{user.email}</p>
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-semibold text-indigo-800 capitalize">{user.role}</span>
        </div>
        <ConnectionStatus />
      </main>
    </>
  );
}
