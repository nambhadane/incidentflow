import { levels } from '../../utils/incident.js';

const colors = {
  P1: 'bg-red-50 text-red-700', P2: 'bg-orange-50 text-orange-800',
  P3: 'bg-amber-50 text-amber-800', P4: 'bg-blue-50 text-blue-700',
  Open: 'bg-red-50 text-red-700', Investigating: 'bg-orange-50 text-orange-800',
  Identified: 'bg-violet-50 text-violet-700', Monitoring: 'bg-blue-50 text-blue-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
};

export function SeverityBadge({ value }) {
  return <span className={'badge ' + colors[value]}>{value} {levels[value]}</span>;
}

export function StatusBadge({ value }) {
  return <span className={'badge rounded-full! ' + colors[value]}><span className="size-1.5 rounded-full bg-current" />{value}</span>;
}
