# IncidentFlow

**Report. Investigate. Resolve.**

IncidentFlow helps software development and DevOps teams report outages, coordinate investigations and document how service was restored.

**Problem.** When updates are scattered across chat threads, it is hard to tell who owns a failure, what the team has tried or how long a fix took. The next engineer may have to reconstruct the same investigation.

**Solution.** Each report connects an affected service to an owner, a timeline and a resolution record. The dashboard highlights unresolved critical incidents and shows mean resolution time for resolved reports.

[Quick demo](#quick-demo) · [Screenshots](#screenshots) · [Architecture](#architecture) · [API](docs/api-documentation.md) · [Test results](docs/testing.md)

## Application preview

![Dashboard showing active incidents, severity, trends and recent reports](docs/screenshots/03-dashboard.png)

## Prerequisites

Install Git. The verified Windows setup uses Node.js 22.12.0 and npm 11.5.2. The local demo and tests use a temporary MongoDB server managed by `mongodb-memory-server-core` (default binary 8.3.16). For persistent data, use a running MongoDB instance or Atlas. No separate MongoDB installation is needed for the demo.

## Installation

The commands below use PowerShell. If script execution is restricted, use `npm.cmd` in place of `npm`.

```powershell
git clone https://github.com/nambhadane/incidentflow.git
cd incidentflow
npm ci
npm --prefix client ci
npm --prefix server ci
```

## Quick demo

No Atlas account or .env file is required. Use two fresh terminals at the repository root. The first run may download a MongoDB binary. If the ports are busy, use the [alternate ports](#alternate-ports) below. Vite allows one dev server per project directory. Use a separate checkout for a second simultaneous demo.

**1. Start the temporary database** in terminal 1 and wait for the ready message on port 27019.

```powershell
npm run demo:db
```

**2. Seed fictional records** in terminal 2. Choose two different temporary passwords, each at least eight characters and at most 72 UTF-8 bytes. The prompts hide your input. These shell variables take precedence over server/.env.

```powershell
$env:NODE_ENV = 'development'
$env:PORT = '5000'
$env:CLIENT_URL = 'http://localhost:5173'
$env:VITE_API_URL = 'http://localhost:5000/api'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27019/incidentflow_demo'
$env:JWT_SECRET = node -p "require('node:crypto').randomBytes(32).toString('hex')"
$env:DEMO_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Demo admin password' -AsSecureString)).Password
$env:DEMO_MEMBER_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Demo member password' -AsSecureString)).Password
npm run seed:demo
$env:DEMO_ADMIN_PASSWORD = $null
$env:DEMO_MEMBER_PASSWORD = $null
```

Wait for **Created fictional demo data with 4 accounts, 6 services and 30 incidents.** If the database is already populated, the original passwords still apply. Entering passwords alone does not create accounts. If seeding is interrupted, check the output before starting the app. A partial seed requires a fresh temporary database.

**3. Start the app** in terminal 2 after the seed succeeds.

```powershell
npm run dev
```

Open [IncidentFlow](http://localhost:5173/login). Sign in with the password you chose for the corresponding role.

| Role | Fictional accounts |
| --- | --- |
| Administrator | alex@example.org |
| Members sharing the demo member password | maya@example.org, sam@example.org, priya@example.org |

### Demonstrate the workflow

Open **INC-0030** as the administrator. Add an investigation note, mark the issue identified and move it to monitoring. Resolve it with a root cause and resolution notes. Review the timeline and return to the dashboard. With the initial 30 incidents across six services, the active count falls from 10 to 9 and the resolved count rises from 20 to 21.

The seed accepts only a direct local `127.0.0.1` connection to `incidentflow_demo` in development or test mode. Rerunning it preserves edits and passwords. It refuses an unrelated populated database. Use fictional information on a trusted machine. The temporary database has no access control. Stop the app first, then the database with Ctrl+C and close both shells. Stopping the database discards its contents.

### Alternate ports

If another session is using the defaults, set `$env:DEMO_DB_PORT = '27149'` in terminal 1 before starting the database. In terminal 2, use the following settings **in place of** the four corresponding defaults above, and add `VITE_DEV_PORT` before seeding. Keep the same secret and password steps. Open [the alternate login page](http://localhost:5187/login).

```powershell
$env:PORT = '5087'
$env:CLIENT_URL = 'http://localhost:5187'
$env:VITE_DEV_PORT = '5187'
$env:VITE_API_URL = 'http://localhost:5087/api'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27149/incidentflow_demo'
```

## Key features

- **Accounts and roles** — Register and sign in with a JWT session that survives refresh. Members can report and claim incidents. Administrators can assign work, reopen incidents and soft-delete records.
- **Services** — Set a service owner and track unresolved incidents. Deactivation preserves historical links.
- **Investigation** — Each report gets a unique ID such as `INC-0030`. Set severity (P1–P4), environment and affected service. Add comments and review assignment changes, status transitions and resolution history including root causes and fixes.
- **Finding work** — Search by incident number or title, combine filters, sort and page through results. My Incidents shows your assignments.
- **Analytics** — Compare 7-day and 30-day trends, status and severity distributions, and mean time to resolution (MTTR) for currently resolved incidents.
- **Responsive layout** — Switch between desktop tables and mobile cards with a collapsible navigation menu.

## Screenshots

The numbered screenshots follow the same fictional incident through resolution. The dashboard above shows the starting counts.

<details>
<summary>View sign-in, incident management, services, analytics and mobile screens</summary>

**Login**

![Login](docs/screenshots/01-login.png)

**Registration**

![Registration](docs/screenshots/02-register.png)

**Incident list**

![Incident list](docs/screenshots/04-incidents.png)

**Create incident**

![Create incident](docs/screenshots/05-create-incident.png)

**Incident details**

![Incident details](docs/screenshots/06-incident-details.png)

**Activity timeline**

![Activity timeline](docs/screenshots/07-activity-timeline.png)

**Service management**

![Service management](docs/screenshots/08-services.png)

**Analytics**

![Analytics](docs/screenshots/09-analytics.png)

**Mobile dashboard**

![Mobile dashboard](docs/screenshots/10-mobile-dashboard.png)

</details>

## Technology stack

| Technology | Category | Purpose |
| --- | --- | --- |
| React, React Router | Frontend | Pages, session state and navigation |
| Axios | HTTP client | Send requests with the session cookie |
| Tailwind CSS, Lucide, Recharts | Interface | Responsive layouts, icons and charts |
| Node.js, Express | API | Routes, middleware and error handling |
| MongoDB, Mongoose | Data | Documents, references, indexes and aggregations |
| Zod, bcryptjs, jsonwebtoken | Validation and identity | Validate input, hash passwords and sign sessions |
| Vite, Oxlint | Development | Dev server, production build and linting |
| Vitest, Supertest, mongodb-memory-server-core | Testing | Test API requests against disposable databases |

## Architecture

React manages forms, navigation and loading states. Express checks identity and inputs, enforces permissions and computes metrics. The browser never connects directly to MongoDB.

```mermaid
flowchart TD
  R[React frontend] --> A[Axios] --> E[Express REST API]
  E -->|Protected requests| Auth[Authentication middleware]
  E -->|Login and registration| V[Validation middleware]
  Auth --> C[Controllers]
  V --> C
  C --> Z[Zod workspace validators]
  C --> S[Domain services]
  C -->|Dashboard aggregation| M[Mongoose models]
  S --> M
  Auth -->|Active account| M
  M --> DB[(MongoDB)]
```

### Incident lifecycle

```mermaid
stateDiagram-v2
  [*] --> Open
  Open --> Investigating
  Investigating --> Identified
  Identified --> Monitoring
  Monitoring --> Resolved
  Resolved --> Investigating : Admin reopens with a reason
```

The assignee or an administrator can advance an incident. Resolving requires a root cause and resolution notes. Reopening preserves the previous resolution in history and removes it from current MTTR. A subsequent resolution measures elapsed time from the original report.

### Role-based permissions

| Action | Admin | Member |
| --- | --- | --- |
| Read incidents, comment, view activity and analytics | All non-deleted incidents | Same |
| View services | Active and inactive | Active catalog only |
| Create, edit or deactivate services | Yes | No |
| Report and assign | Leave unassigned or choose any active user | Leave unassigned or assign to self |
| Change assignment | Assign or reassign | Claim unassigned work for self |
| Edit details | Any non-deleted incident | Assigned work or own unassigned report |
| Advance status or resolve | Any eligible incident | Assigned work only |
| Reopen or soft-delete | Yes, with a reason required for reopening | No |

### Database design

The four application collections are `users`, `services`, `incidents` and `counters`. Only the optional demo uses `demo_seeds` to track seed completion.

```mermaid
erDiagram
  USER ||--o{ SERVICE : owns
  USER ||--o{ SERVICE : creates
  SERVICE ||--o{ INCIDENT : has
  USER ||--o{ INCIDENT : reports
  USER o|--o{ INCIDENT : handles
  USER o|--o{ INCIDENT : resolves
  INCIDENT ||--|{ ACTIVITY : embeds
  USER ||--o{ ACTIVITY : performs
```

Activity entries live inside incident documents. The counter allocates numbers independently of these relationships.

- **User** stores an account, password hash, role and active flag.
- **Service** references its owner and creator, both users.
- **Incident** references a service, reporter, optional assignee and resolver. Embedded activity records hold actors, timestamps, comments and changes. Version checks protect concurrent edits.
- **Counter** uses an atomic MongoDB increment to allocate numbers such as `INC-0031`. A failed creation can leave a gap.

Unique indexes protect email addresses, service names and incident numbers. Compound indexes support recent, status, severity, service and user queries. Updates match the current version and append activity in one write. A competing edit returns HTTP 409. Comments append atomically.

See [architecture and trade-offs](docs/architecture.md) for the permissions and consistency rules.

### Project layout

```text
client/
  src/
    components/  Shared widgets, charts and incident views
    pages/       Route screens
    layouts/     Authentication and workspace navigation
    context/     Session state
    hooks/       Data loading and mutations
    services/    HTTP clients
    utils/       Formatting and permission helpers
server/
  scripts/       Demo database, seeds and administrator promotion
  src/
    routes/      Express endpoints
    middleware/  Session, role and readiness checks
    controllers/ HTTP request and response handling
    services/    Business rules and database operations
    models/      Mongoose schemas and indexes
    validators/  Zod request schemas
    config/      Environment and database connection
    utils/       Tokens and HTTP helpers
  tests/         API and database tests
docs/            Design, API, testing, AI log and screenshots
```

## Persistent development setup

Skip this section for the demo. In a fresh shell, use a running local MongoDB or create a database user with access limited to your development database in Atlas. Allow your current IP in Atlas and use the Node.js driver URI with a database name. Percent-encode credentials in that URI.

```powershell
if (-not (Test-Path -LiteralPath server/.env)) {
  Copy-Item -LiteralPath server/.env.example -Destination server/.env
}
```

Edit [the example settings](server/.env.example) in your private **server/.env** copy.

### Environment variables

| Variable | Purpose | Required | Safe example |
| --- | --- | --- | --- |
| NODE_ENV | Runtime mode | Yes | `development` |
| PORT | API port | Yes | `5000` |
| CLIENT_URL | Exact allowed browser origin | Yes | `http://localhost:5173` |
| MONGODB_URI | Server database | Yes | `mongodb://127.0.0.1:27017/incidentflow` |
| JWT_SECRET | Server signing key | Yes | `<private random hex string>` |
| BCRYPT_SALT_ROUNDS | Password hashing cost | Optional, 10–15 | `12` |
| VITE_API_URL | Public client API base | Optional | `http://localhost:5000/api` |
| VITE_DEV_PORT | Vite port in the shell | Optional | `5173` |
| DEMO_DB_PORT | Temporary database port | Optional | `27019` |
| DEMO_ADMIN_PASSWORD | Initial demo admin password | First demo seed only | `<temporary admin password>` |
| DEMO_MEMBER_PASSWORD | Initial demo member password | First demo seed only | `<different temporary password>` |

Use the PowerShell JWT_SECRET command in [Quick demo](#quick-demo) to generate 32 random bytes as hex in the current shell. For persistent use, generate and save a separate secret privately in server/.env. Validation requires at least 32 characters and 10 distinct characters. Keep client settings in the shell or client/.env.local. Never place secrets in Vite variables.

## Running the application

Run `npm run dev` at the root. The API runs at http://localhost:5000/api. Open [the client](http://localhost:5173) and register a member. [Health](http://localhost:5000/api/health) checks Express and [readiness](http://localhost:5000/api/ready) checks MongoDB. Startup leaves the database unseeded.

### Promote an administrator

Verify the account owner and target database, then replace the example with the registered address. Refresh the session after promotion.

```powershell
npm --prefix server run promote-admin -- member@example.org --confirm
```

Create a service under **Services** before reporting your first incident. For a local development database, an optional `npm --prefix server run seed-services -- --confirm` adds six services using the earliest active admin.

## API summary

All routes use the `/api` prefix. See [API documentation](docs/api-documentation.md) for request bodies, permissions, version headers and errors.

| Routes | Purpose |
| --- | --- |
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | Account and session |
| `GET /users`, `GET /dashboard/summary` | Directory and workspace metrics |
| `GET /services`, `POST /services`, `GET /services/:id`, `PATCH /services/:id` | Service catalog |
| `GET /incidents`, `POST /incidents`, `GET /incidents/:id`, `PATCH /incidents/:id`, `DELETE /incidents/:id` | Search, report, edit and soft-delete |
| `PATCH /incidents/:id/assign`, `PATCH /incidents/:id/status`, `POST /incidents/:id/comments`, `GET /incidents/:id/activity` | Ownership, lifecycle and timeline |

## Testing and debugging

```powershell
npm test
npm run build
npm run lint
client/node_modules/.bin/oxlint.cmd server/src server/scripts server/tests server/vitest.config.js
```

**96 tests passed across six suites.** Configuration unit tests (10), health (5), database operations (2), authentication and permissions (29), workspace APIs and workflows (47) and the demo seed (3) cover validation, persistence, concurrent changes and analytics. The production build writes to `client/dist`. The build and both lint checks passed. Tests launch disposable local MongoDB processes. Separate automated checks in Microsoft Edge covered mobile, tablet and desktop layouts. Namrata confirmed startup on her laptop. See [verification results and coverage limits](docs/testing.md).

## Security

Passwords are hashed with bcrypt. An eight-hour signed JWT travels in an HTTP-only, SameSite=Lax cookie with Secure enabled in production. The API verifies the session and current account, checks roles and ownership, validates inputs and requires the configured origin on writes. Zod rejects unexpected fields. Profile responses omit password hashes. Login and registration share a limit of 15 attempts per IP per 15 minutes. Keep secrets out of Git and all client-side Vite settings.

## AI development experience

I installed and used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) throughout the development of IncidentFlow to accelerate scaffolding, debugging, validation, and testing while maintaining full ownership of the architecture and final code.

### Specific tasks assisted by Code0

1. **Backend API & Role-Based Authorization Scaffolding**
   - **How Code0 helped:** Generated initial Express route handlers, controller structures, and middleware patterns for JWT session verification and Admin vs. Member permission checks.
   - **Independent verification:** Reviewed every route and middleware rule against the permission matrix, ensuring members cannot reassign others' incidents, deactivate services, or reopen/soft-delete records.
   - **Outcome:** Delivered a clean, modular REST API with strict role-based access control.

2. **Mongoose Schema Design & Optimistic Concurrency Control**
   - **How Code0 helped:** Assisted in structuring the `users`, `services`, `incidents`, and `counters` schemas, compound indexes, and atomic update queries for embedded activity timelines.
   - **Independent verification:** Tested concurrent edit scenarios to verify that version mismatches return HTTP `409 Conflict` and that `counters` allocate unique sequential IDs (`INC-XXXX`) without race conditions.
   - **Outcome:** Reliable data modeling with safe concurrent updates and fast dashboard aggregations.

3. **Request Validation & Security Hardening with Zod**
   - **How Code0 helped:** Drafted Zod schemas for authentication, service management, and incident lifecycle transitions, as well as strict field-rejection rules and bcrypt/cookie configuration.
   - **Independent verification:** Tested malformed payloads, unexpected extra fields, and invalid status transitions (e.g., resolving without a root cause) to confirm proper `400` and `403` error responses.
   - **Outcome:** Consistent input validation across all endpoints with zero leaked password hashes.

4. **Frontend Dashboard, Analytics & Responsive UI**
   - **How Code0 helped:** Accelerated building React components, Recharts visualizations for 7-day/30-day trends and MTTR metrics, and Tailwind CSS responsive layouts switching between desktop tables and mobile cards.
   - **Independent verification:** Manually tested all workflows in Microsoft Edge across desktop, tablet, and mobile viewports, verifying loading states, filter combinations, and timeline updates.
   - **Outcome:** A responsive, intuitive interface that updates live metrics accurately as incidents move to resolution.

5. **Automated API & Workflow Testing (Vitest + Supertest)**
   - **How Code0 helped:** Helped write test suites covering authentication, permissions, incident workflows, analytics calculations, and the disposable `mongodb-memory-server-core` demo seed.
   - **Independent verification:** Executed the full test suite (`npm test`), production build (`npm run build`), and Oxlint checks locally to verify all 96 tests pass across 6 suites with zero lint errors.
   - **Outcome:** High-confidence test coverage validating end-to-end API behavior and edge cases.


## Known limitations

- All users share one workspace. Incident reporting is manual and there are no infrastructure probes, live WebSocket updates or email alerts.
- The demo database disappears on shutdown. Embedded timelines are subject to MongoDB's document size limit.
- Rate limits are local to one process. A production deployment needs HTTPS, browser route fallback and same-site cookie configuration. Hosted operation has not been verified.

## Future improvements

Real-time notifications, monitoring integrations, Slack and email alerts, multiple team workspaces, SLA tracking and advanced incident reporting.

## Author

[Namrata Bhadane](https://github.com/nambhadane)
