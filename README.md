# IncidentFlow

**Report. Investigate. Resolve.**

During an outage, ownership, investigation notes and fixes often get scattered across conversations. IncidentFlow aims to give developers and DevOps teams one incident record from first alert to resolution.

## Incident management workspace

The Express API supports service administration, incident reporting, assignment, investigation comments, resolution and reopening. All active accounts share one team workspace. Members can see every live incident. There is no organization or tenant separation.

Use the dashboard to see active and critical incidents, then open a filtered list directly from any metric. Search by incident number or title, claim work, record investigation notes and review resolution history. Analytics shows 7-day and 30-day trends, severity, status and mean time to resolution. [Development checklist](docs/checklist.md) · [API walkthrough](docs/api-documentation.md#try-the-workflow)

![Incident overview](docs/screenshots/03-dashboard.png)

Screenshots show fictional accounts and incidents stored in an isolated local MongoDB database. The application starts without demo data.

[Login](docs/screenshots/01-login.png) · [Register](docs/screenshots/02-register.png) · [Mobile dashboard](docs/screenshots/10-mobile-dashboard.png) · [Incident list](docs/screenshots/04-incidents.png) · [New incident](docs/screenshots/05-create-incident.png) · [Investigation](docs/screenshots/06-incident-details.png) · [Activity timeline](docs/screenshots/07-activity-timeline.png) · [Services](docs/screenshots/08-services.png) · [Analytics](docs/screenshots/09-analytics.png)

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

Open [IncidentFlow](http://localhost:5173). Register a new user and refresh the dashboard to confirm session restoration. Sign out and revisit /dashboard to see the login redirect. The [health](http://localhost:5000/api/health) and [readiness](http://localhost:5000/api/ready) endpoints are also available directly with the example ports. Restart after configuration changes. Use Ctrl+C to stop both services. If PowerShell blocks npm.ps1, use npm.cmd.

## Run a fictional demo

After the three npm installs above, open two fresh PowerShell terminals at the repository root. You can skip the .env setup for this demo. Stop any other IncidentFlow server first. In terminal 1 run the following command and wait for the ready message. The first run may download a MongoDB binary.

```powershell
npm run demo:db
```

In terminal 2 use two distinct, temporary passwords of 8 or more characters each, up to 72 UTF-8 bytes. The prompts hide your input. These settings apply to this shell and take precedence over server/.env.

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

After the seed succeeds, run `npm run dev` in terminal 2. Open [the login page](http://localhost:5173/login). Use alex@example.org with the admin password. The three fictional members maya@example.org, sam@example.org and priya@example.org share the temporary member password. Try opening INC-0030, adding a comment and advancing it to resolution. Compare the dashboard before and after.

The seed creates four users, six services and 30 incidents over 30 UTC dates. A repeat run preserves edits and passwords. The command refuses production, remote hosts, other database names and populated databases without a completed seed marker. If interrupted partway, start a fresh disposable instance. Keep this unauthenticated local database on a trusted machine and use only fictional information. Stop terminal 2 and then terminal 1 with Ctrl+C and close both shells. Stopping the temporary database discards its contents.

## Promote an administrator

An operator with trusted server and database access can promote an existing active member. Verify the intended database and the identity of the account owner first. Email ownership verification is outside the current scope. Replace the example address with the intended member's address.

```powershell
npm --prefix server run promote-admin -- member@example.org --confirm
```

The command changes only the role and update timestamp. It never creates a user. Reload the dashboard to see the new role. There is no public role-changing endpoint.

## Demonstrate the workflow

1. After promotion, refresh the admin session. Choose **Services → New service**, set the name and owner, and save. This works with local MongoDB or Atlas.
2. Open **New Incident** and report an unassigned P1 incident affecting that service. Search for its INC number, filter by severity and edit the description.
3. In a separate browser profile, register a second member. Open the incident and select **Claim incident**. Check **My Incidents** and add a comment.
4. Start investigation, mark the cause identified, move to monitoring and resolve with a root cause and resolution notes. Inspect the timeline and the Analytics page.
5. Return to the admin session and reload the detail page. Reopen with a reason and reassign. Verify the dashboard counts and previous resolution record. Use **Delete** and confirm only for a disposable demonstration incident.

Totals exclude deleted incidents. Reopening restores the active count and removes the prior resolution from MTTR and the resolved trend. A subsequent resolution uses elapsed time since the original report. See [metric definitions](docs/architecture.md#dashboard-and-analytics).

## Optional local service seed

After promoting an existing local account, run this command from the repository root.

```powershell
npm --prefix server run seed-services -- --confirm
```

The command requires development or test mode and a plain loopback MongoDB URI with a database name, without credentials or options. It refuses production and Atlas connections. It uses the earliest active admin as creator and owner. Running it again preserves existing services, owners and inactive flags.

The six names are Authentication Service, Payment API, Order Management Service, Notification Service, Database Service and Frontend Application. For Atlas, use the authenticated service creation endpoint. Startup never seeds data.

## Stack and checks

React, React Router, Context, Vite, Tailwind v4, Axios, Lucide, Recharts and React Hot Toast power the client. Node.js, Express, Mongoose, MongoDB, Zod, bcryptjs and jsonwebtoken handle validation, persistence and sessions.

| Command | Purpose |
| --- | --- |
| `npm test` | Vitest and Supertest against temporary local MongoDB processes |
| `npm run lint` | Check client code with Oxlint |
| `npm run build` | Generate the production client in client/dist |

Tests require no Atlas account or .env file. The first run downloads and caches a MongoDB binary. See [architecture and limitations](docs/architecture.md), [API examples](docs/api-documentation.md) and [verification](docs/testing.md).

## AI development experience

Codex assisted with development, troubleshooting and verification across Phases 1–6. The [AI usage log](docs/ai-usage.md) records that work. Code0 activities are still pending.
