import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Timer } from 'lucide-react';
import { duration, levels } from '../../utils/incident.js';
import { Empty } from '../common/UI.jsx';

const palette = ['#ef4444', '#f97316', '#f4b522', '#5085ef'];

function day(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function Trend({ trends }) {
  const [days, setDays] = useState(7);
  const series = trends.slice(-days);
  return <section className="panel p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="panel-title">Incident trends</h2>
      <select className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium" aria-label="Trend period"
        value={days} onChange={event => setDays(Number(event.target.value))}>
        <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
      </select>
    </div>
    <div className="mt-3 mb-5 flex items-center gap-2 text-xs font-medium text-slate-600">
      <span className="h-0.5 w-4 bg-indigo-600" />Created <span className="ml-3 h-0.5 w-4 bg-emerald-600" />Resolved
      <span className="ml-auto text-slate-500">UTC</span>
    </div>
    <div className="h-[202px] min-w-0 text-xs">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={series} margin={{ top: 8, right: 16, left: -20, bottom: 0 }} aria-label="Daily incidents created and resolved">
          <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.18} /><stop offset="100%" stopColor="#4f46e5" stopOpacity={0.01} />
          </linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
          <XAxis dataKey="date" axisLine={false} tickLine={false} tickFormatter={day} tickMargin={10} minTickGap={15} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tickMargin={10} />
          <Tooltip labelFormatter={day} contentStyle={{ borderRadius: 10 }} />
          <Area dataKey="created" name="Created" type="monotone" stroke="#4f46e5" fill="url(#area)" strokeWidth={2.5} isAnimationActive={false} />
          <Area dataKey="resolved" name="Resolved" type="monotone" stroke="#059669" fill="none" strokeWidth={2.5} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <ul className="sr-only">{series.map(row => <li key={row.date}>{row.date}, {row.created} created, {row.resolved} resolved</li>)}</ul>
  </section>;
}

function Severity({ data }) {
  const slices = Object.entries(levels).map(([key, label], index) =>
    ({ name: key + ' ' + label, value: data.severity[key], fill: palette[index] }));
  return <section className="panel flex flex-col p-5">
    <h2 className="panel-title">Severity distribution</h2>
    {data.total ? <div className="flex flex-1 flex-wrap items-center justify-evenly gap-4 py-4">
      <div className="relative size-[160px]">
        <PieChart width={160} height={160} aria-label="All incidents by severity">
          <Pie data={slices.filter(row => row.value)} dataKey="value" innerRadius={55} outerRadius={78}
            paddingAngle={2} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false} />
          <Tooltip />
        </PieChart>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <strong className="text-3xl">{data.total}</strong><span className="text-xs text-slate-500">Incidents</span>
        </div>
      </div>
      <div className="min-w-32 space-y-3.5 text-[13px]">{slices.map(row =>
        <div key={row.name} className="flex items-center gap-2">
          <span className="size-2.5 rounded-full" style={{ background: row.fill }} />{row.name}
          <strong className="ml-auto pl-2">{row.value}</strong>
        </div>)}</div>
    </div> : <Empty title="No severity data">Report an incident to see its severity here.</Empty>}
    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4 text-[13px] text-slate-600">
      <Timer size={17} />Mean time to resolution<strong className="ml-auto text-slate-900">{duration(data.mttrMs)}</strong>
    </div>
  </section>;
}

export default function Charts({ data }) {
  return <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]"><Trend trends={data.trends} /><Severity data={data} /></div>;
}
