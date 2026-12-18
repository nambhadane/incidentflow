import { statuses } from '../src/models/Incident.js';
import { statusChange } from '../src/services/incidentWorkflow.js';

export const team = [
  ['Alex Morgan', 'alex@example.org'],
  ['Maya Chen', 'maya@example.org'],
  ['Sam Rivera', 'sam@example.org'],
  ['Priya Shah', 'priya@example.org'],
];

export const catalog = [
  ['Payment API', 'Card authorization, refunds and checkout transactions.'],
  ['Authentication', 'Sign-in, access tokens and session refresh.'],
  ['Order Service', 'Order creation and fulfilment across regions.'],
  ['Notifications', 'Email delivery, push alerts and webhooks.'],
  ['Core Database', 'Primary storage and replication for customer records.'],
  ['Web Application', 'Customer storefront and account management.'],
];

// Oldest first. Each case identifies its service, observed symptom and investigation.
const cases = [
  ['Refund webhook retries', 0, 'Slow acknowledgment from the ledger', 'Queued ledger updates asynchronously'],
  ['Unexpected sign-outs', 1, 'Clock skew across token issuers', 'Synchronized the affected hosts'],
  ['Orders missing tracking numbers', 2, 'Carrier schema changed', 'Updated the tracking field mapping'],
  ['Notification queue backlog', 3, 'Consumer concurrency reduced after release', 'Restored worker concurrency'],
  ['Database connection pool exhaustion', 4, 'Connections held after cancelled requests', 'Released handles on cancellation'],
  ['Frontend deployment failure', 5, 'Artifact manifest missing a bundle', 'Republished the previous build'],
  ['Failed bank transfers', 0, 'Expired gateway certificate', 'Rotated the certificate'],
  ['Unauthorized access error', 1, 'Incorrect token audience configuration', 'Corrected the audience setting'],
  ['Order processing failure', 2, 'Stalled inventory reservation worker', 'Restarted the worker and replayed pending orders'],
  ['Duplicate delivery alerts', 3, 'Missing deduplication key', 'Restored message deduplication'],
  ['Redis cache connectivity issue', 4, 'Obsolete cache endpoint', 'Updated service discovery'],
  ['Broken storefront images', 5, 'Stale CDN asset references', 'Invalidated the affected paths'],
  ['Payment gateway timeout', 0, 'Slow upstream authorization', 'Moved requests to the healthy gateway'],
  ['Authentication token expiry', 1, 'Refresh window shorter than session lifetime', 'Aligned expiry settings'],
  ['Order search returning stale results', 2, 'Index updates paused', 'Resumed indexing and caught up on updates'],
  ['Delayed password reset emails', 3, 'Sender quota exhausted', 'Moved transactional messages to the backup sender'],
  ['Replica synchronization lag', 4, 'Large backfill competing with replication', 'Throttled the backfill'],
  ['Checkout form fails to load', 5, 'Browser bundle incompatible with cached markup', 'Restored the compatible bundle'],
  ['Card verification errors', 0, 'Regional gateway rejects new payload format', 'Restored the original request format'],
  ['Single sign-on redirect loop', 1, 'Callback path changed during migration', 'Corrected the callback path'],
  ['Inventory reservation deadlocks', 2, 'Workers acquiring locks in different orders', 'Standardized lock ordering'],
  ['Push alerts not delivered', 3, 'Expired provider credentials', 'Rotated the delivery key'],
  ['Slow customer lookups', 4, 'Query plan reverted to a full scan', 'Restored the lookup index'],
  ['API response latency', 5, 'Dashboard making repeated requests', 'Removed redundant requests'],
  ['Refund confirmation delays', 0, 'Settlement jobs queued behind bulk imports', 'Separated settlement workers'],
  ['Read replica connection spikes', 4, 'Connection count rose after scaling', 'Reduced pool size per worker'],
  ['Email delivery delay', 3, 'Provider throttled a burst of messages', 'Applied per-domain throttling'],
  ['Delayed order confirmations', 2, 'Confirmation queue is draining slowly', 'Added two consumers'],
  ['Session refresh requests timing out', 1, 'Token store is reporting high latency', 'Redirected token reads'],
  ['Elevated error rate during checkout', 0, 'Card payments intermittently return 502 in the EU region', 'Reverted gateway configuration'],
];

const daysAgo = [28, 27, 26, 25, 23, 22, 20, 18, 16, 14, 12, 10, 8, 6, 6, 5, 5, 5, 4, 3, 3, 3, 3, 2, 2, 1, 1, 1, 0, 0];
const states = [4, 4, 4, 4, 3, 4, 4, 4, 2, 4, 4, 4, 4, 4, 1, 4, 4, 3, 4, 4, 4, 4, 2, 4, 1, 0, 4, 3, 2, 1];

export function demoIncidents(users, services, now = Date.now()) {
  const minute = 60000;
  return cases.map(([title, service, finding, fix], index) => {
    const ageMinutes = daysAgo[index] * 1440 + (cases.length - index) * (daysAgo[index] ? 24 : 50);
    const time = offset => new Date(now - (ageMinutes - offset) * minute);
    const stage = states[index];
    const reporter = users[index % users.length];
    const assignee = stage ? users[(index + 3) % users.length] : null;
    const record = {
      incidentId: 'INC-' + String(index + 1).padStart(4, '0'),
      title, description: finding + '. The team is reviewing recent changes and the impact on affected requests.',
      environment: ['Production', 'Staging', 'Development', 'Production', 'Production'][index % 5],
      service: services[service]._id, reportedBy: reporter._id, assignedTo: assignee?._id ?? null,
      status: 'Open', severity: ['P2', 'P3', 'P3', 'P4', 'P2', 'P1'][index % 6],
      createdAt: time(0), history: [],
    };
    function append(offset, actor, event) {
      record.history.push({ ...event, timestamp: time(offset), actor: actor._id });
      record.updatedAt = time(offset);
    }
    append(0, reporter, { type: 'created', description: 'Incident reported.', newValue: { title, severity: record.severity, status: 'Open' } });
    if (assignee) append(2, users[0], { type: 'assigned', description: 'Incident assigned.', oldValue: null, newValue: assignee._id });
    for (let step = 1; step <= stage; step++) {
      const offset = [0, 5, 18, 27, 35 + (index % 9) * 13][step];
      const input = { status: statuses[step] };
      if (step === 4) Object.assign(input, {
        rootCause: finding, resolution: fix,
        preventiveAction: 'Add a regression check for ' + title.toLowerCase() + '.',
      });
      const change = statusChange(record, input, assignee, time(offset));
      Object.assign(record, change.changes);
      for (const event of change.events) append(offset, assignee, event);
      if (step === 1) append(10, assignee, {
        type: 'comment_added', description: 'Comment added.',
        comment: finding + '. Comparing the error logs with the last deployment.',
      });
      if (step === 3) append(29, assignee, {
        type: 'comment_added', description: 'Comment added.', comment: fix + '. Watching for recurrence.',
      });
    }
    return record;
  });
}
