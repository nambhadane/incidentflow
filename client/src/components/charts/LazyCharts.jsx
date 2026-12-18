import { lazy, Suspense } from 'react';

const Charts = lazy(() => import('./Charts.jsx'));

export default function LazyCharts({ data }) {
  return <Suspense fallback={<div role="status" className="panel p-6">Loading charts…</div>}>
    <Charts data={data} />
  </Suspense>;
}
