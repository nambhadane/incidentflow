import axios from 'axios';

// Effects may be cleaned up immediately during navigation or a StrictMode remount.
// Wait one microtask before starting a read so a cancelled effect sends no request.
export function startRead(signal, read) {
  queueMicrotask(() => {
    if (!signal.aborted) read();
  });
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  withCredentials: true,
});
