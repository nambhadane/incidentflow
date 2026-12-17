# IncidentFlow

**Report. Investigate. Resolve.**

During an outage, ownership, investigation notes and fixes can get scattered across different conversations. IncidentFlow aims to give developers and DevOps teams one incident record from the first alert through resolution.

## Phase 2 · MongoDB connectivity

The welcome page checks API availability and MongoDB readiness independently. Select **Check again** to refresh both results. Accounts and incident workflows are [planned](docs/checklist.md).

![IncidentFlow showing separate API and MongoDB checks](docs/screenshots/welcome.png)

## Run locally

Use Node.js 22.12.0 and npm. Install the locked dependencies from the repository root.

```powershell
npm ci
npm --prefix client ci
npm --prefix server ci
```

### Connect to MongoDB Atlas

1. Create or select a cluster in your Atlas project. Create a database user with read/write access limited to the intended development database.
2. Add your current IP address to the project's network access list.
3. In the cluster's Connect dialog, choose Drivers and Node.js. Use the Atlas connection string, specifying the development database name before the query string. Percent-encode special characters in credentials. See the [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/?interface=atlas-ui).
4. If server/.env is absent, create it from [server/.env.example](server/.env.example). Keep existing private settings intact. Set MONGODB_URI privately in this file and supply a long, randomly generated JWT_SECRET for future authentication. A local MongoDB URI is also supported.
5. Set NODE_ENV to development, PORT to the desired API port and CLIENT_URL to the exact frontend origin without a trailing slash. BCRYPT_SALT_ROUNDS is optional and defaults to 12. Keep database credentials out of client variables, Git and screenshots.

```powershell
npm run dev
```

Open [IncidentFlow](http://localhost:5173). With the example ports, [health](http://localhost:5000/api/health) reports API availability and [readiness](http://localhost:5000/api/ready) checks MongoDB. For a different API port, set VITE_API_URL in client/.env.local to the backend URL including /api. Restart after editing configuration. Ctrl+C stops development. If PowerShell blocks npm.ps1, use npm.cmd.

## Stack and checks

React, React Router, Vite, Tailwind CSS v4 and Lucide render the interface. Axios calls Node.js and Express. Helmet and CORS configure response headers. Zod validates server settings. Mongoose connects to MongoDB.

| Command | Purpose |
| --- | --- |
| `npm test` | Run Vitest and Supertest with a temporary local MongoDB process |
| `npm run lint` | Check the React client with Oxlint |
| `npm run build` | Generate the production frontend in client/dist |

Tests need no Atlas account or environment file. The first run downloads a MongoDB binary and can take several minutes. See [architecture](docs/architecture.md), [API contract](docs/api-documentation.md) and [test instructions](docs/testing.md).

## AI development experience

Codex assisted with the foundation, MongoDB integration and verification. The [AI usage log](docs/ai-usage.md) tracks assistance. Code0 activities remain to be documented.
