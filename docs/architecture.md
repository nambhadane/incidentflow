# Architecture

The root scripts run separate Vite and Express processes. Production must serve the client over HTTPS with an SPA fallback for browser routes and the API on the same site.

## Request and response lifecycle

The [system diagram](../README.md#architecture) shows the client and API boundary. React pages own form state. Shared hooks call Axios services so components use the same cookie and error handling rules.

1. Express checks the request origin before routing. Authentication routes apply rate limits and validation middleware. Workspace routes verify readiness and the current account before dispatching protected requests.
2. Route middleware checks resource IDs and administrator privileges where required. Controllers validate workspace request bodies and queries using strict Zod schemas. Clients cannot supply server-managed history through an edit.
3. Services check references, permissions and lifecycle rules. Mongoose models enforce schema constraints and indexes. The dashboard controller aggregates in MongoDB to report totals across all pages.
4. Controllers return JSON with an HTTP status. The Express 4 handler forwards rejected controller promises to the shared error middleware. The client shows validation feedback, reloads affected records on success and leaves conflicting changes for a person to review.

## Browser and session

1. BrowserRouter mounts AuthProvider. It asks GET /api/auth/me for the current user with Axios credentials enabled. A loading screen prevents redirects while the request is pending.
2. A 401 means the visitor is signed out. A network or database failure shows service checks and a manual retry. The client does not automatically replay POST requests.
3. PublicRoute redirects authenticated visitors away from login and registration. ProtectedRoute redirects guests to login. DashboardLayout provides the workspace navigation. Profile displays the safe account fields returned by the API. No token is stored in localStorage.
4. Login and registration set the profile in React state. Logout waits for the server to clear the cookie before removing that profile. The browser checks the session again on reload.

## Server and database

The startup module loads server/.env outside test mode. Zod reports invalid field names without printing values. createApp builds Express independently of MongoDB startup. Health and readiness are available during connection attempts. Database-dependent auth and workspace routes require a successful readiness ping. Logout can still clear a cookie during an outage.

Mongoose uses five-second server selection and connection timeouts. Initial failures retry after ten seconds. The driver monitors established connections for recovery. Readiness checks the connection state and issues a two-second ping. SIGINT and SIGTERM stop retries, drain HTTP requests and close MongoDB with a ten-second shutdown deadline.

## User records

| Field | Rules |
| --- | --- |
| name | Trimmed, 2–60 characters |
| email | Validated, trimmed, lowercase, unique index |
| password | bcrypt hash excluded from normal queries and JSON serialization |
| role | member by default, or admin |
| isActive | Defaults to true |
| lastLogin | Updated after successful password login |
| createdAt and updatedAt | Managed by Mongoose |

Registration accepts a strict list of fields and always creates a member. The service checks for duplicates, waits for the unique index and maps a competing insert's duplicate-key error to HTTP 409. Passwords must contain at least eight characters, cannot consist entirely of whitespace and must fit in 72 UTF-8 bytes. The model hashes changed passwords in a save hook. Future password changes must use document save because query updates bypass that hook. See [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## Authentication and authorization

The controller sends only id, name, email, role, createdAt and lastLogin. A signed HS256 JWT contains the user ID as subject and issued/expiry timestamps. The token and host-only cookie both expire after eight hours. The cookie uses HttpOnly, SameSite=Lax, Path=/ and Secure in production. Logout clears the same cookie options.

protect verifies the signature, algorithm and expiry, then loads the current active account from MongoDB. authorize checks the database role against the permitted roles and returns 403 on insufficient access. Service writes and incident deletion use requireDatabase, protect and authorize('admin'). Operators promote existing users through the [local CLI](../README.md#promote-an-administrator).

Helmet adds response headers. Credentialed CORS and an explicit Origin check allow only the configured frontend. Every write requires a matching Origin, including login and logout. This is the server's CSRF check alongside SameSite cookies. See [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html). Auth JSON bodies are limited to 8 KB and workspace requests to 128 KB. Auth endpoints permit 120 requests per IP per minute with an additional combined 15 login and registration attempts per 15 minutes.

## Limitations

- Logout clears this browser's cookie. There is no server-side token revocation list. A previously copied valid token can remain valid until expiry unless the account is deactivated or deleted.
- Role changes apply on the next protected request. An open page keeps its current data until a mutation, navigation or refresh. There is no live cross-browser synchronization.
- Rate limits are in process and reset on restart. Multi-instance deployment needs a shared store and correctly configured proxy trust.
- Email verification, account recovery and multi-factor authentication are outside the current scope. A duplicate signup returns 409 and therefore reveals whether an email is registered.

## Shared workspace

All accounts share one team. There is no tenant boundary. Before onboarding multiple organizations, add workspace membership checks and scope every query, unique index and counter to the correct tenant.

### Relationships and storage

| Collection | Fields and relationships |
| --- | --- |
| Users | Existing accounts supply service owners, reporters, assignees, resolvers and activity actors. The assignment directory returns active users with only _id and name. |
| Services | Trimmed name (1–100 characters), description (up to 500), owner and createdBy user references, isActive, timestamps and version. A case-insensitive unique index reserves names even after deactivation. |
| Incidents | Unique incidentId, title (5–150), description (10–5000), severity (P1–P4, default P3), status (default Open), environment, service, reportedBy, optional assignedTo, lifecycle metadata, history, version, deletedAt and timestamps. |
| Counters | One document keyed by incident. An atomic increment with upsert supplies the next number. Formatting pads to at least four digits. A unique incidentId index backs it up. Failed inserts can leave gaps. |

Service and user references avoid duplicating profiles. The API populates only user IDs and names, plus service IDs, names and active flags. A service stays in MongoDB when deactivated, so older incidents still reference it. New links require a currently active service. Reference validation and the incident write are separate operations. An account or service could be deactivated between them.

### Permissions

| Action | Member | Admin |
| --- | --- | --- |
| View services | Active | Active and inactive |
| Create, edit, deactivate or reactivate services | No | Yes |
| View active user names, live incidents and activity | Yes | Yes |
| Report incidents | Unassigned or assigned to self | Unassigned or any active user |
| Edit title, description, severity, service or environment | Assigned to self or own unassigned report | Any live incident |
| Assign | Claim unassigned work for self | Assign or reassign to an active user |
| Advance status and resolve | Assigned to self | Any eligible incident |
| Reopen | No | Yes, with reason |
| Comment | Any live incident | Any live incident |
| Soft delete | No | Yes |

Members must claim an unassigned report before advancing it. A resolved incident remains visible until deleted. Only the status endpoint sets or clears resolution metadata.

### Incident lifecycle

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> Investigating
    Investigating --> Identified
    Identified --> Monitoring
    Monitoring --> Resolved: Root cause and resolution required
    Resolved --> Investigating: Admin supplies reopening reason
```

The transition function in server/src/services/incidentWorkflow.js validates the current state, actor and required details. It sets resolvedAt and resolvedBy on the server. resolutionDurationMs measures elapsed time since the original creation, including earlier cycles if reopened. Reopening copies the previous root cause, resolution, optional preventive action, resolver, time and duration into history before clearing current resolution fields.

### Activity and concurrency

Each incident embeds its own ordered activity array. An event contains a type, actor reference, timestamp and description. Changes include relevant old and new values. Comments and reopening reasons are plain strings. React renders these as text without injecting HTML.

The initial insert includes creation and any initial assignment. Later writes use a single MongoDB update with a version and deletion check, field changes, a version increment and an append to history. If another request wins the race, the losing update returns 409 without writing a misleading event. The status change and the distinct resolution or reopening event are stored together. Comments use an atomic append and increment, so two commenters can both succeed. Service edits use Mongoose optimistic concurrency.

Clients can send the version from their last read in If-Match. Without it, version checks protect changes that race during server processing. A later request from an old browser view can still overwrite a completed edit. On conflict, fetch the latest version and review the changes before resubmitting.

Embedded history works with a standalone MongoDB instance and needs no multi-document transaction. Normal reads omit history. The activity endpoint returns the full timeline in chronological order, with insertion order breaking ties. This design is bounded by MongoDB's document size limit. Very long histories would need archival or a separate, transactionally maintained event collection.

Deletion appends an event and sets deletedAt. List, count, detail, activity and mutation queries exclude deleted documents. The dashboard aggregation also matches `{ deletedAt: null }`. Compound indexes support recent incidents, status/severity and service or user filters. Literal case-insensitive substring searches may scan many records. Offset pagination has a stable ID tie-breaker but concurrent inserts can shift pages.

## React workspace

DashboardLayout wraps the protected pages. It uses a fixed, collapsible desktop sidebar and a native modal drawer at smaller widths. Navigation and Escape close the drawer. The session provider redirects guests and uses the existing diagnostics when restoration fails.

- Dashboard and Analytics share lazily loaded Recharts components. The dashboard requests the five latest incidents separately from the summary.
- Incidents and My Incidents share a URL-driven table and mobile cards. Search waits 300 ms. My Incidents overrides assignedTo with the current account ID. Pagination, sorting and filtering run on the server.
- The shared resource hook cancels obsolete reads. The mutation hook guards against repeated clicks and sends no automatic retries. The Axios client includes the session cookie. Incident edits, status transitions, assignments, service updates and deletion send If-Match. A stale version returns 409. Review the latest record before reapplying changes.
- Creation and editing share a form. Changing an existing assignment is a separate confirmed write. The timeline and incident metadata reload after successful actions. Assignment controls, authorized service management, resolution, reopening and soft deletion follow the API permission matrix.
- Services display the number of unresolved incidents per service. This describes incident records only. No infrastructure monitoring probes run.

## Dashboard and analytics

GET /api/dashboard/summary uses authenticated MongoDB aggregation for the single shared workspace. After excluding soft-deleted records, a facet groups counts by status and severity, counts unresolved P1 incidents, computes mean duration, and groups created and resolved dates. Counts cover every page. The last 30 UTC calendar days include today and are zero-filled in ascending order. The chart defaults to the final seven days.

Active includes every non-resolved incident. The resolution trend counts the latest resolvedAt of currently resolved incidents. MTTR averages resolvedAt minus createdAt in milliseconds across all currently resolved incidents with valid, nonnegative intervals. With no valid durations it returns null. A reopened incident keeps its creation date and previous timeline entries, leaves the resolved trend and MTTR, and re-enters active counts. If resolved again, its duration includes the entire time from the first report. Historical trend values can therefore change.

## Request lifecycle and local demonstration

The client schedules reads in a microtask so React's immediate development cleanup can cancel a redundant read. Each resource tracks its request path and refresh number. A comment changes the incident version. The detail page shares a submission lock across actions and waits for both the refreshed incident and its timeline before enabling the next change. Server version checks still protect concurrent edits by other sessions.

The demo database launcher binds a temporary MongoDB process to 127.0.0.1 on port 27019 by default. Set DEMO_DB_PORT for a separate local instance and match the port in MONGODB_URI. The Vite development server uses port 5173 unless VITE_DEV_PORT is supplied in the shell. See [alternate ports](../README.md#alternate-ports). The separate seed command accepts a direct loopback connection to incidentflow_demo only in development or test mode. It checks for existing documents, claims a unique marker, hashes passwords with the user model, creates related records and initializes the incident counter. It uses the same transition logic as the API. The completed marker makes later calls a no-op. These writes span collections without a transaction. An interrupted run can leave a partial database and requires a fresh disposable instance. Neither application startup nor registration invokes the seed.
