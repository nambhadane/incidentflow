# Phase 5 verification

## Reproduce automated checks

From the repository root after installing dependencies, run the following commands.

```powershell
npm test
npm run build
npm run lint
client/node_modules/.bin/oxlint.cmd server/src server/scripts server/tests server/vitest.config.js
```

Vitest disables environment file loading. Database suites create temporary MongoDB processes on loopback using mongodb-memory-server-core. Each suite takes its URI directly from its disposable instance. The promotion test supplies that URI and a generated test secret to the CLI in test mode. No development or production Atlas data is used. The initial MongoDB binary download may take several minutes.

## Results

| Suite | Passed | Scope |
| --- | ---: | --- |
| env.test.js | 10 | Parsing, defaults, invalid or missing settings, weak secrets and bcrypt cost |
| health.test.js | 5 | Liveness, 404, readiness, logout and workspace responses during a database outage |
| database.test.js | 2 | Connection, ping, document creation, reading, updating and deletion |
| auth.test.js | 29 | Registration, concurrent duplicates, normalization, strict fields, hashing, Unicode limits, login, cookies, JWT rejection, sessions, CLI promotion, role enforcement, origin checks and throttling |
| workspace.test.js | 47 | Service administration, seed idempotence, permissions, user projections, incident lifecycle, concurrent writes, comments, filters, pagination, deletion and dashboard aggregation |
| **Total** | **93** | **5 files passed** |

Vite built the production client. Client and server Oxlint checks passed. The Phase 2 startup check also verified retry after initial connection failure and HTTP and database shutdown.

## Phase 4 database and API checks

The workspace suite registers four users through the real auth routes. It changes roles and account state only in its dedicated disposable database. It creates ten incidents in parallel and verifies distinct sequential numbers. Two claimants compete for one incident and two edits target one version. Each race has one success and one conflict, with no extra activity. Concurrent comments both persist.

The suite checks the prior resolution snapshot after reopening, verifies deletion via a direct database read and confirms that deleted records disappear from API reads, counts and comment writes. The seed command runs twice in isolation without overwriting an inactive service. Calls without confirmation fail.

## Phase 5 checks

The four new dashboard tests verify authentication, 30 zero-filled UTC dates, totals beyond the first page, active filtering, per-service counts, deletion exclusion, reopening, invalid intervals and the distinction between historical MTTR and recent trends. The existing outage case covers the protected summary route. Authentication tests check the safe profile field list including createdAt.

Headless Microsoft Edge used the root development command with isolated MongoDB instances and temporary test configuration. The following browser checks ran separately from Vitest.

| Scenario | Observed result |
| --- | --- |
| Registration, session refresh, CLI promotion, login and logout | Passed with separate admin and member sessions |
| Empty workspace and missing services | First-use guidance appeared before service creation |
| Service management | Created, edited, deactivated and reactivated a service through the admin UI. Member creation control was absent. |
| Incident forms and recovery | Inline validation worked. A failed create retained the title, rapid double submission sent one create request, and changing assignment retained an unsaved title. |
| List and navigation | Title search, severity and status filters, filtered dashboard links, sorting, page size, next page, reset and My Incidents passed |
| Investigation | Member claimed a report, added a comment and completed all valid stages. A blocked comment request retained its text. Required resolution fields were enforced. |
| Results | Details displayed the duration and resolution notes. Dashboard showed one resolved incident and a sub-minute MTTR. Admin reopening removed that MTTR, restored active counts and recorded the reason. |
| Permissions and deletion | Unauthorized edit, delete and reopen controls were absent. Admin reassignment, cancellation and confirmed deletion worked. |
| Outages | Blocking API traffic showed session recovery. Retry succeeded after unblocking. Stopping MongoDB showed unavailable database status. |
| Responsive layouts | Dashboard, incidents, creation, detail, services, analytics, profile and assigned work fit at 375, 768 and 1440 pixels. Mobile drawer navigation and Escape worked. No unexpected console warnings or errors were observed in the final runs. |

The screenshot run inserted 37 fictional incidents into a separate temporary MongoDB instance. It exercised the 30-day selector and captured the nine requested desktop and mobile screenshots. These fixtures are absent from the application and startup scripts. Browser checks were run from a temporary harness and are not included in npm test. Reproduce the core workflow with the [demo instructions](../README.md#demonstrate-the-workflow).

## Earlier Edge browser checks

A separate headless Edge run exercised npm run dev with an isolated MongoDB instance and ephemeral test settings. These checks are separate from the earlier Vitest suite.

1. Visited /dashboard while signed out and observed the login redirect. Captured [login](screenshots/login.png) and [registration](screenshots/register.png) at 1440 × 900.
2. Switched to 375 × 812, checked [mobile registration](screenshots/mobile-register.png), toggled password visibility and confirmed mismatched passwords were rejected. Registered a member and checked for horizontal overflow on registration and dashboard.
3. Reloaded the [dashboard](screenshots/dashboard.png) and verified the session survived and localStorage was empty. Visiting /login returned the signed-in user to /dashboard.
4. Logged out, triggered duplicate registration and invalid login feedback, then signed in successfully. An unknown path showed the 404 page.
5. Blocked API requests and observed the session retry page with unknown database status. Unblocked requests and recovered the session using Retry session. Stopped the disposable database and verified that the API remained connected while MongoDB showed unavailable.

Atlas access, a deployed HTTPS environment and interactive testing by the candidate remain unverified.

The Phase 4 Edge regression run repeated the existing authentication and outage checks without changing the frontend. It promoted the temporary account via the CLI and used credentialed browser fetch requests to create a service, report and assign an incident, add a note, advance through resolution, reopen, inspect history and soft delete. The final list excluded the deleted incident. These browser requests exercise the API directly from the existing dashboard.
