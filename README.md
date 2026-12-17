# IncidentFlow

**Report. Investigate. Resolve.**

During an outage, ownership, investigation notes and fixes can get scattered across different conversations. IncidentFlow aims to give developers and DevOps teams one incident record from the first alert through resolution.

## Phase 1 · Connection check

The welcome page checks the Express API on load, shows the time of the last attempt and lets you retry. The application currently runs without accounts, incident data or a MongoDB instance. See the [development checklist](docs/checklist.md) for upcoming features.

![IncidentFlow welcome screen connected to the local API](docs/screenshots/welcome.png)

## Run locally

Use Node.js 22.12.0 and npm. From the repository root, install the three locked dependency sets on first use.

```powershell
npm ci
npm --prefix client ci
npm --prefix server ci
npm run dev
```

Open [IncidentFlow](http://localhost:5173) and select **Check again** to issue another request. The [health endpoint](http://localhost:5000/api/health) also works directly in a browser. Press Ctrl+C in the terminal to stop both processes. If PowerShell blocks npm.ps1, use npm.cmd in place of npm.

No environment file is required. To override defaults, copy [server/.env.example](server/.env.example) to server/.env. Set CLIENT_URL to the exact browser origin. If changing PORT to 5050, for example, set `VITE_API_URL=http://localhost:5050/api` in client/.env.local and restart both processes. Keep secrets out of client variables and Git.

## Stack and checks

React, React Router, Vite, Tailwind CSS v4 and Lucide render the interface. Axios calls Node.js and Express. Helmet and CORS configure response headers. MongoDB and Mongoose are planned for persistence.

| Command | Purpose |
| --- | --- |
| `npm test` | Run Vitest and Supertest against Express |
| `npm run lint` | Check client code with Oxlint |
| `npm run build` | Generate the production frontend in client/dist |

See [architecture](docs/architecture.md), [API contract](docs/api-documentation.md) and [test instructions](docs/testing.md).

## AI development experience

Codex assisted with the Phase 1 implementation and checks. Code0 activities have yet to be documented. The [AI usage log](docs/ai-usage.md) will record each task, independent verification and outcome before submission.
