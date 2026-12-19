# HTTP API

The example base URL is http://localhost:5000/api. Browser requests include credentials. POST, PATCH and DELETE requests require an Origin header matching CLIENT_URL exactly. Use application/json for registration and login. Responses use JSON and authentication responses disable caching.

## Endpoints

| Method and path | Success | Other outcomes |
| --- | --- | --- |
| GET /api/health | 200 with status ok and a liveness message | Independent of MongoDB |
| GET /api/ready | 200 with status ready | 503 with status unavailable |
| POST /api/auth/register | 201 with user and session cookie | 400 invalid fields, 409 duplicate |
| POST /api/auth/login | 200 with user and session cookie | 400 invalid fields, 401 invalid credentials or inactive user |
| GET /api/auth/me | 200 with current database profile | 401 missing, expired or invalid session, inactive or deleted account |
| POST /api/auth/logout | 200 and cookie cleared, including repeated calls | Works while MongoDB is unavailable |

Other responses include 403 for an untrusted origin or insufficient privileges, 404 for unknown routes, 413 for oversized bodies, 429 for rate limits and 503 for unavailable persistence. A 503 should prompt a manual retry once the service recovers.

## Registration

POST /api/auth/register with the following shape. Replace the password placeholder privately. Public requests containing role or any other unexpected field are rejected.

```json
{
  "name": "Casey Morgan",
  "email": "casey@example.org",
  "password": "<your private password>"
}
```

Example 201 response body. The browser receives the session via Set-Cookie.

```json
{
  "user": {
    "id": "0123456789abcdef01234567",
    "name": "Casey Morgan",
    "email": "casey@example.org",
    "role": "member",
    "createdAt": "2026-12-01T09:00:00.000Z",
    "lastLogin": null
  }
}
```

## Login and profile

POST /api/auth/login accepts only the email and password.

```json
{ "email": "casey@example.org", "password": "<your private password>" }
```

Login returns the same profile shape with lastLogin set to an ISO timestamp. GET /api/auth/me takes no body. The browser sends the HTTP-only session cookie automatically. Incorrect credentials return HTTP 401.

```json
{ "error": "Invalid email or password." }
```

## Logout

POST /api/auth/logout requires no body. The browser applies the expired cookie sent with this response.

```json
{ "message": "Signed out." }
```

## Diagnostics

Check the liveness and readiness endpoints independently from PowerShell.

```powershell
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:5000/api/ready
```

PowerShell reports HTTP 503 as an error. Check database configuration and network access if it persists.

## Workspace endpoints

Use the authenticated session from login or registration. Every write must carry the configured frontend Origin. Use JSON for bodies. Resource paths use MongoDB _id values. Use the human-readable INC number in search. Single-record responses wrap the record in `{ "success": true, "data": ... }`. Collection responses use a data array. See the [permission matrix](architecture.md#permissions).

| Method | Path | Success and input |
| --- | --- | --- |
| GET | /api/dashboard/summary | 200, workspace totals, distributions, duration and 30 daily buckets |
| GET | /api/users | 200, active user IDs and names |
| GET | /api/services | 200, active services for members, all for admins, with activeIncidents counts |
| GET | /api/services/:id | 200, visible service |
| POST | /api/services | 201, admin supplies name and optional description and owner ID. Owner defaults to creator. |
| PATCH | /api/services/:id | 200, admin changes name, owner, description or isActive |
| POST | /api/incidents | 201, title, description, environment, service ID and optional severity and assignedTo |
| GET | /api/incidents | 200, filtered and paginated list |
| GET | /api/incidents/:id | 200, incident with safe references and version |
| PATCH | /api/incidents/:id | 200, edit title, description, environment, severity or service |
| DELETE | /api/incidents/:id | 200, admin soft deletion returns incidentId |
| PATCH | /api/incidents/:id/assign | 200, assignedTo must be an active user ID |
| PATCH | /api/incidents/:id/status | 200, status and the details required for that transition |
| POST | /api/incidents/:id/comments | 201, comment string of 1–2000 characters after trimming, returns the event |
| GET | /api/incidents/:id/activity | 200, chronological activity with safely populated actors |

Service and incident PATCH requests and incident DELETE accept an optional If-Match header containing the last seen numeric version, for example `If-Match: "2"`. PATCH requires at least one permitted field. Server-controlled IDs, history, reporter, timestamps and resolution metadata cannot be supplied in ordinary edits. Use the dedicated assignment and status endpoints.

### Dashboard summary

GET /api/dashboard/summary requires a valid session and database readiness. The server returns success and a data object with these fields. No pagination or date parameters are needed.

| Field | Meaning |
| --- | --- |
| total, active, critical, resolved | All non-deleted incidents, unresolved incidents, unresolved P1 incidents and resolved incidents respectively |
| severity | P1 through P4 counts including zero values |
| status | Counts for all five workflow states |
| mttrMs | Mean duration in milliseconds or null when no valid resolution exists |
| trends | 30 ordered objects containing date (YYYY-MM-DD in UTC), created and resolved counts |

Reopening removes a prior resolution from both the trend and mean while preserving the incident's creation and activity. The chart period changes the displayed buckets only. GET /api/incidents?status=Active&severity=P1 returns the records behind the critical card.

### Filters and pagination

```http
GET /api/incidents?severity=P1&status=Open&page=1&limit=10
```

| Parameter | Accepted values |
| --- | --- |
| search | Literal case-insensitive substring of incidentId or title, up to 150 characters |
| severity | P1, P2, P3 or P4 |
| status | Open, Investigating, Identified, Monitoring, Resolved or Active (list filter for all unresolved states) |
| environment | Production, Staging or Development |
| service, assignedTo, reportedBy | One 24-digit hexadecimal MongoDB ID per filter |
| page | 1–1000000, default 1 |
| limit | 1–100, default 10 |
| sortBy | createdAt (default), updatedAt, severity, status, title, incidentId or resolvedAt |
| order | desc (default) or asc, with _id as the tie-breaker |

Filters combine with AND. Unknown keys, arrays, invalid values and nested query operators return 400. An empty result looks like this.

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

### Try the workflow

Use a disposable local development database for this walkthrough. Register, [promote the test account](../README.md#promote-an-administrator) and refresh the dashboard. The following JavaScript runs in the browser console on the local IncidentFlow frontend with the default API port. The browser sends its own cookie and Origin. Use a fresh service name on subsequent runs or reuse an existing service from GET /services.

```js
async function call(path, method = 'GET', body) {
  const response = await fetch('http://localhost:5000/api' + path, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result.data;
}

const service = await call('/services', 'POST', { name: 'Checkout Gateway' });
const incident = await call('/incidents', 'POST', {
  title: 'Checkout timeout',
  description: 'Checkout requests time out after 30 seconds.',
  severity: 'P1',
  environment: 'Staging',
  service: service._id,
});
const path = '/incidents/' + incident._id;
await call(path + '/assign', 'PATCH', { assignedTo: incident.reportedBy._id });
await call(path + '/status', 'PATCH', { status: 'Investigating' });
await call(path + '/comments', 'POST', { comment: 'Checking connection pool metrics.' });
await call(path + '/status', 'PATCH', { status: 'Identified' });
await call(path + '/status', 'PATCH', { status: 'Monitoring' });
await call(path + '/status', 'PATCH', {
  status: 'Resolved',
  rootCause: 'Connection pool exhausted',
  resolution: 'Restored the previous pool limit',
  preventiveAction: 'Alert on pool saturation',
});
await call(path + '/status', 'PATCH', { status: 'Investigating', reason: 'Timeouts returned' });
console.table(await call(path + '/activity'));
```

Resolution requires nonempty rootCause and resolution. preventiveAction is optional. Each is limited to 5000 characters. Only admins can reopen a resolved incident, with a reason of 1–2000 characters. To test soft deletion on this sample, run `await call(path, 'DELETE')` and verify subsequent detail reads return 404.

### Errors

For example, `GET /api/incidents?severity=P9` with a valid session returns HTTP 400.

```json
{ "error": "Invalid or missing field: severity" }
```

A member attempting `POST /api/services` receives HTTP 403.

```json
{ "error": "Access denied." }
```

Errors use a JSON error string. Invalid fields, bad references and illegal transitions return 400. Missing authentication returns 401. Forbidden actions return 403. Missing, hidden and deleted records return 404. Duplicate names, stale versions and competing claims return 409. Readiness failures return 503. Unexpected server failures return 500 without internal details.

## Demo and conflict handling

[Local demo setup](../README.md#quick-demo) uses CLI commands. There is no HTTP seed or password reset route. The demo uses the usual authenticated endpoints. A fresh seed has 30 incidents, 10 active, 2 active critical and 20 resolved. Resolving INC-0030 in the screenshot walkthrough changes the split to 9 active and 21 resolved.

After a comment or change, retrieve the updated incident before sending the next versioned change. On HTTP 409, reload the record, review other changes and reapply only the intended edits.
