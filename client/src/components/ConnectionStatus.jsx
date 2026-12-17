import { useEffect, useState } from 'react';
import { RefreshCw, Server } from 'lucide-react';
import { api } from '../services/api.js';

const labels = { checking: 'Checking', online: 'Connected', offline: 'Unavailable' };
const colors = {
  checking: 'bg-slate-100 text-slate-600',
  online: 'bg-emerald-50 text-emerald-800',
  offline: 'bg-rose-50 text-rose-800',
};

export default function ConnectionStatus() {
  const [status, setStatus] = useState('checking');
  const [checkedAt, setCheckedAt] = useState(null);
  const checking = status === 'checking';

  useEffect(() => {
    if (!checking) return;
    const controller = new AbortController();

    async function checkHealth() {
      let result = 'offline';
      try {
        const { data } = await api.get('/health', { signal: controller.signal });
        if (data?.status === 'ok') result = 'online';
      } catch {
        // Network failures and timeouts both allow a manual retry.
      }
      if (!controller.signal.aborted) {
        setCheckedAt(new Date().toLocaleTimeString());
        setStatus(result);
      }
    }

    checkHealth();
    return () => controller.abort();
  }, [checking]);

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-3 font-semibold">
          <Server className="text-indigo-600" size={21} aria-hidden="true" />
          Backend API
        </h3>
        <span role="status" className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${colors[status]}`}>
          <span className="size-2 rounded-full bg-current" />{labels[status]}
        </span>
      </div>
      <dl className="my-6 space-y-4 border-y border-slate-100 py-5 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-slate-500">Endpoint</dt>
          <dd><code>GET /api/health</code></dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-slate-500">Last checked</dt>
          <dd>{checking ? 'Checking…' : checkedAt}</dd>
        </div>
      </dl>
      {status === 'offline' && (
        <p role="alert" className="mb-5 text-sm text-rose-800">
          Health check failed. Confirm the API is running and check the server URL.
        </p>
      )}
      <button type="button" disabled={checking} onClick={() => setStatus('checking')}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 disabled:opacity-60">
        <RefreshCw size={16} aria-hidden="true" />
        {checking ? 'Checking connection…' : 'Check again'}
      </button>
    </div>
  );
}
