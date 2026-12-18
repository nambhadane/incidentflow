import { useEffect, useState } from 'react';
import { Database, RefreshCw, Server } from 'lucide-react';
import { api, startRead } from '../services/api.js';

const indicators = {
  checking: ['Checking', 'bg-slate-100 text-slate-600'],
  online: ['Connected', 'bg-emerald-50 text-emerald-800'],
  offline: ['Unavailable', 'bg-rose-50 text-rose-800'],
  unknown: ['Unknown', 'bg-amber-50 text-amber-900'],
};

function StatusRow({ icon: Icon, title, path, status }) {
  const [label, colors] = indicators[status];
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-5">
      <div className="flex items-center gap-3">
        <Icon className="text-indigo-600" size={21} aria-hidden="true" />
        <div>
          <h3 className="font-semibold">{title}</h3>
          <code className="text-xs text-slate-500">GET /api/{path}</code>
        </div>
      </div>
      <span role="status" className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${colors}`}>
        <span className="sr-only">{title}</span>
        <span className="size-2 rounded-full bg-current" />{label}
      </span>
    </div>
  );
}

async function checkService(path, expected, signal) {
  try {
    const { data } = await api.get(path, { signal });
    if (data?.status === expected) return 'online';
  } catch (error) {
    if (error.response?.status === 503 && error.response.data?.status === 'unavailable') {
      return 'offline';
    }
  }
  // If the API cannot answer, database connectivity is unknown.
  return path === '/ready' ? 'unknown' : 'offline';
}

export default function ConnectionStatus() {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (result) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function checkConnections() {
      const [backend, database] = await Promise.all([
        checkService('/health', 'ok', signal),
        checkService('/ready', 'ready', signal),
      ]);
      if (!signal.aborted) {
        setResult({ backend, database, time: new Date().toLocaleTimeString() });
      }
    }

    startRead(signal, checkConnections);
    return () => controller.abort();
  }, [result]);

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 pb-6 pt-2 shadow-sm sm:px-8 sm:pb-8">
      <div className="divide-y divide-slate-100 border-b border-slate-100">
        <StatusRow icon={Server} title="Backend API" path="health" status={result?.backend ?? 'checking'} />
        <StatusRow icon={Database} title="MongoDB" path="ready" status={result?.database ?? 'checking'} />
      </div>
      <p className="my-5 flex justify-between text-sm text-slate-600">
        Last checked <span>{result?.time ?? 'Checking…'}</span>
      </p>
      {result?.backend === 'offline' && (
        <p role="alert" className="mb-4 text-sm text-rose-800">Check that the API is running and the server URL is correct.</p>
      )}
      {result?.database === 'offline' && (
        <p role="alert" className="mb-4 text-sm text-rose-800">MongoDB is unavailable. Check the database connection and try again.</p>
      )}
      <button type="button" disabled={!result} onClick={() => setResult(null)}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 disabled:opacity-60">
        <RefreshCw size={16} aria-hidden="true" />
        {result ? 'Check again' : 'Checking connections…'}
      </button>
    </div>
  );
}
