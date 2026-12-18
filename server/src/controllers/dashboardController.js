import Incident, { severities, statuses } from '../models/Incident.js';

function counts(rows, keys) {
  const values = new Map(rows.map(row => [row._id, row.count]));
  return Object.fromEntries(keys.map(key => [key, values.get(key) ?? 0]));
}

export async function summary(req, res) {
  const day = 86400000;
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 29);
  const end = new Date(start.getTime() + 30 * day);
  const validResolution = {
    status: 'Resolved', createdAt: { $type: 'date' }, resolvedAt: { $type: 'date' },
    $expr: { $gte: ['$resolvedAt', '$createdAt'] },
  };
  const group = field => ({ $group: { _id: field, count: { $sum: 1 } } });
  function daily(field, conditions = {}) {
    return [
      { $match: { ...conditions, [field]: { $gte: start, $lt: end } } },
      group({ $dateToString: { format: '%Y-%m-%d', date: '$' + field } }),
    ];
  }

  const [metrics] = await Incident.aggregate([
    { $match: { deletedAt: null } },
    { $facet: {
      severity: [group('$severity')],
      status: [group('$status')],
      critical: [{ $match: { status: { $ne: 'Resolved' }, severity: 'P1' } }, { $count: 'count' }],
      duration: [
        { $match: validResolution },
        { $group: { _id: null, mean: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
      ],
      created: daily('createdAt'),
      resolved: daily('resolvedAt', validResolution),
    } },
  ]);

  const dates = Array.from({ length: 30 }, (_, i) =>
    new Date(start.getTime() + i * day).toISOString().slice(0, 10));
  const created = counts(metrics.created, dates);
  const resolved = counts(metrics.resolved, dates);
  const status = counts(metrics.status, statuses);
  const total = Object.values(status).reduce((sum, value) => sum + value, 0);
  res.json({ success: true, data: {
    total, active: total - status.Resolved, resolved: status.Resolved,
    critical: metrics.critical[0]?.count ?? 0,
    mttrMs: metrics.duration[0]?.mean ?? null,
    severity: counts(metrics.severity, severities), status,
    trends: dates.map(date => ({ date, created: created[date], resolved: resolved[date] })),
  } });
}
