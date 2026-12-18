# IncidentFlow

**Report. Investigate. Resolve.**

When a checkout fails, one engineer may be investigating logs while another tracks customer reports in chat. IncidentFlow gives the team one place to see which service is affected, who owns the investigation and what restored service. Each incident keeps its history even if the problem returns.

[Quick demo](#quick-demo) · [Screenshots](#screenshots) · [Architecture](#architecture) · [API](docs/api-documentation.md) · [Test results](docs/testing.md)

![Dashboard showing active incidents, severity, trends and recent reports](docs/screenshots/03-dashboard.png)

## Installation

Install Git. The verified Windows setup uses Node.js 22.12.0 and npm 11.5.2. The commands below use PowerShell. If script execution is restricted, use `npm.cmd` in place of `npm`.

```powershell
git clone https://github.com/nambhadane/incidentflow.git
cd incidentflow
npm ci
npm --prefix client ci
npm --prefix server ci
```

## Quick demo

No Atlas account or .env file is required. Use two fresh terminals at the repository root. The first run may download a MongoDB binary. If the ports are busy, use the [alternate ports](#alternate-ports) below.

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

- **Accounts and roles** — Register, sign in and restore a session on refresh. Members can report and claim incidents. Administrators can assign work, reopen incidents and soft-delete records.
- **Services** — Set a service owner and track unresolved incidents. Deactivation preserves historical links.
- **Investigation** — Record severity, environment and affected service. Add comments and review assignment changes, status transitions and resolution history.
- **Finding work** — Search by incident number or title, combine filters, sort and page through results. My Incidents shows your assignments.
- **Analytics** — Compare 7-day and 30-day trends, status and severity distributions, and mean time to resolution (MTTR) for currently resolved incidents.
- **Responsive layout** — Switch between desktop tables and mobile cards with a collapsible navigation menu.

## Screenshots

The numbered screenshots follow the same fictional incident through resolution. The dashboard above shows the starting counts.

| Stage | Views |
| --- | --- |
| Sign in | [Login](docs/screenshots/01-login.png) · [Registration](docs/screenshots/02-register.png) |
| Report | [Incident management](docs/screenshots/04-incidents.png) · [New incident](docs/screenshots/05-create-incident.png) |
| Investigate | [Incident details](docs/screenshots/06-incident-details.png) · [Activity timeline](docs/screenshots/07-activity-timeline.png) |
| Review | [Services](docs/screenshots/08-services.png) · [Analytics](docs/screenshots/09-analytics.png) · [Mobile dashboard](docs/screenshots/10-mobile-dashboard.png) |

## Technology stack

| Area | Technologies and purpose |
| --- | --- |
| Client | React and React Router for views and navigation, Axios for HTTP requests |
| Interface | Tailwind CSS for layout, Lucide for icons, Recharts for analytics |
| API | Node.js and Express for routing, middleware and request handling |
| Persistence | MongoDB and Mongoose for documents, references, indexes and aggregations |
| Security | Zod for validation, bcryptjs for password hashing, jsonwebtoken for sessions |
| Tooling | Vite for builds, Oxlint for linting, Vitest and Supertest for API tests, mongodb-memory-server-core for disposable databases |

## Architecture

A protected workspace request follows this path.

```mermaid
flowchart LR
  R[React] --> A[Axios]
  A --> E[Express routes]
  E --> Auth[Authentication middleware]
  Auth --> C[Controllers]
  C --> S[Domain services]
  S --> M[Mongoose]
  C --> M
  Auth --> M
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

### Database design

- **User** stores an account, password hash, role and active flag.
- **Service** references its owner and creator, both users.
- **Incident** references a service, reporter, optional assignee and resolver. Embedded activity records hold actors, timestamps, comments and changes. Version checks protect concurrent edits.
- **Counter** uses an atomic MongoDB increment to allocate numbers such as `INC-0031`. A failed creation can leave a gap.

See [architecture and trade-offs](docs/architecture.md) for the permissions and consistency rules.

### Project layout

```text
client/
  src/
    components/  context/  hooks/  layouts/
    pages/       services/ utils/
server/
  scripts/       Demo database, seeds and administrator promotion
  src/
    config/      controllers/  middleware/  models/
    routes/      services/     utils/       validators/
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

| Variable | Local example or instruction |
| --- | --- |
| NODE_ENV | `development` |
| PORT | `5000` for Express |
| CLIENT_URL | `http://localhost:5173` exactly, without a trailing slash |
| MONGODB_URI | `mongodb://127.0.0.1:27017/incidentflow` or your private Atlas URI |
| JWT_SECRET | Generate a separate random 32-byte secret encoded as hex. Validation requires at least 32 characters and 10 distinct characters. |
| BCRYPT_SALT_ROUNDS | Optional integer from 10 to 15, default 12 |

Run `npm run dev` at the root. Open [the client](http://localhost:5173) and register a member. [Health](http://localhost:5000/api/health) checks Express and [readiness](http://localhost:5000/api/ready) checks MongoDB. Startup leaves the database unseeded.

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
| Under `/incidents/:id` — `PATCH /assign`, `PATCH /status`, `POST /comments`, `GET /activity` | Ownership, lifecycle and timeline |

## Testing

```powershell
npm test
npm run build
npm run lint
client/node_modules/.bin/oxlint.cmd server/src server/scripts server/tests server/vitest.config.js
```

**96 tests passed across six suites.** The production client build and both lint checks passed. Tests launch disposable local MongoDB processes. Browser checks run separately. See [verification results and coverage limits](docs/testing.md).

## Security

Passwords are hashed with bcrypt. An eight-hour signed JWT travels in an HTTP-only, SameSite=Lax cookie with Secure enabled in production. The API verifies the session and current account, checks roles and ownership, validates inputs and requires the configured origin on writes. Login and registration are rate limited. Keep secrets out of Git and all client-side Vite settings.

## AI-assisted development

Codex assisted with implementation, debugging, tests, browser checks and documentation. The [development log](docs/ai-usage.md) distinguishes these checks from independent review. No verified Code0 activities have been recorded.

## Known limitations

All active users share one workspace. People report incidents manually. The application does not monitor infrastructure or synchronize other users' changes live. Embedded activity history is bounded by MongoDB's document size limit. Rate limits are local to one server process.

## Future improvements

Real-time notifications, monitoring integrations, multiple workspaces, email notifications and advanced incident reporting.

## Author

[Namrata Bhadane](https://github.com/nambhadane)
