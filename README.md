# IncidentFlow

**Report. Investigate. Resolve.**

During an outage, ownership, investigation notes and fixes often get scattered across conversations. IncidentFlow aims to give developers and DevOps teams one incident record from first alert to resolution.

## Phase 4 · Incident and service APIs

The Express API supports service administration, incident reporting, assignment, investigation comments, resolution and reopening. All active accounts share one team workspace. Members can see every live incident. There is no organization or tenant separation.

The React dashboard still shows the signed-in profile and connectivity checks. Incident screens are the [next phase](docs/checklist.md). See the [API walkthrough](docs/api-documentation.md#try-the-workflow) for a complete example using the existing browser session.

![IncidentFlow sign-in screen](docs/screenshots/login.png)

[Registration](docs/screenshots/register.png) · [Mobile registration](docs/screenshots/mobile-register.png) · [Temporary dashboard](docs/screenshots/dashboard.png)

## Run locally

Use Node.js 22.12.0 and npm. Install the locked dependencies from the repository root.

```powershell
npm ci
npm --prefix client ci
npm --prefix server ci
if (-not (Test-Path -LiteralPath server/.env)) {
  Copy-Item -LiteralPath server/.env.example -Destination server/.env
}
```

Configure **server/.env** privately. Never commit this file or put secrets in Vite variables.

1. For Atlas, create a database user with read/write access limited to your development database. Add your current IP to the project's network access list. Select **Connect → Drivers → Node.js** and configure MONGODB_URI with the database name before the query string. Percent-encode special characters in credentials. See the [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/?interface=atlas-ui). A running local MongoDB server is also supported.
2. Use a secure generator to create a random 32-byte or longer JWT_SECRET encoded as hex or base64. Validation requires at least 32 characters and 10 distinct characters. Use a different secret per environment.
3. Keep NODE_ENV, PORT and CLIENT_URL aligned with [the example](server/.env.example). CLIENT_URL is the exact browser origin without a trailing slash. BCRYPT_SALT_ROUNDS defaults to 12 and accepts 10–15. If changing the API port, update VITE_API_URL in client/.env.local to the API URL including /api. Keep both local URLs on the same hostname for cookie support.

```powershell
npm run dev
```

Open [IncidentFlow](http://localhost:5173). Register a new user, refresh the dashboard and check both indicators. Sign out and revisit /dashboard to see the login redirect. The [health](http://localhost:5000/api/health) and [readiness](http://localhost:5000/api/ready) endpoints are also available directly with the example ports. Restart after configuration changes. Use Ctrl+C to stop both services. If PowerShell blocks npm.ps1, use npm.cmd.

## Promote an administrator

An operator with trusted server and database access can promote an existing active member. Verify the intended database and the identity of the account owner first. Email ownership verification is outside the current scope. Replace the example address with the intended member's address.

```powershell
npm --prefix server run promote-admin -- member@example.org --confirm
```

The command changes only the role and update timestamp. It never creates a user. Reload the dashboard to see the new role. There is no public role-changing endpoint.

## Optional local service seed

After promoting an existing local account, run this command from the repository root.

```powershell
npm --prefix server run seed-services -- --confirm
```

The command requires development or test mode and a plain loopback MongoDB URI with a database name, without credentials or options. It refuses production and Atlas connections. It uses the earliest active admin as creator and owner. Running it again preserves existing services, owners and inactive flags.

The six names are Authentication Service, Payment API, Order Management Service, Notification Service, Database Service and Frontend Application. For Atlas, use the authenticated service creation endpoint. Startup never seeds data.

## Stack and checks

React, React Router, Context, Vite, Tailwind v4, Axios, Lucide and React Hot Toast power the client. Node.js, Express, Mongoose, MongoDB, Zod, bcryptjs and jsonwebtoken handle validation, persistence and sessions.

| Command | Purpose |
| --- | --- |
| `npm test` | Vitest and Supertest against temporary local MongoDB processes |
| `npm run lint` | Check client code with Oxlint |
| `npm run build` | Generate the production client in client/dist |

Tests require no Atlas account or .env file. The first run downloads and caches a MongoDB binary. See [architecture and limitations](docs/architecture.md), [API examples](docs/api-documentation.md) and [verification](docs/testing.md).

## AI development experience

Codex assisted with development, troubleshooting and verification across Phases 1–4. The [AI usage log](docs/ai-usage.md) records that work. Code0 activities are still pending.
