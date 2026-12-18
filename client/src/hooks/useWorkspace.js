import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { api, startRead } from '../services/api.js';
import { failure } from '../services/workspace.js';

export function useResource(path) {
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const { signal } = controller;
    startRead(signal, () => api.get(path, { signal })
      .then(({ data }) => {
        if (!signal.aborted) setResult({ path, revision, ...data });
      })
      .catch(error => {
        if (!signal.aborted) setResult({ path, revision, error: failure(error) });
      }));
    return () => controller.abort();
  }, [path, revision]);

  const current = result?.path === path ? result : null;
  return {
    ...current,
    loading: Boolean(path && !current),
    refreshing: Boolean(current && current.revision !== revision),
    reload: () => setRevision(n => n + 1),
  };
}

export function useAction() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(request, message, done) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await request();
      toast.success(message);
      done(response.data.data);
    } catch (err) {
      setError(failure(err));
      toast.error(failure(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
