# Verification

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
| demo.test.js | 3 | Seed restrictions, preservation of unrelated data and passwords, repeat runs, timeline ordering, resolution durations, aggregate and daily counts, recent records and next incident number |
| **Total** | **96** | **6 files passed** |

Vite built the production client. Client and server Oxlint checks passed. The Phase 2 startup check also verified retry after initial connection failure and HTTP and database shutdown.

## Phase 7 clean installation

Codex copied the intended project source and lockfiles to a new directory outside the working repository on Windows with Node.js 22.12.0 and npm 11.5.2. The copy excluded dependencies, private environment files, builds and local data. This checked the local submission files. A public GitHub clone and another machine were not tested.

All three npm ci commands passed. npm reported zero known vulnerabilities for each install. The six suites above, production build, client lint and server lint passed.

Two repeat runs hit test time limits during CLI startup. Administrator promotion exceeded five seconds and two consecutive service seeds exceeded their combined 15 seconds. Each child process now has a 15-second limit. Those tests allow 20 and 35 seconds respectively including database assertions. Vitest uses at most two workers to limit parallel MongoDB startups. The assertions are unchanged.

The default ports were occupied. The verification harness stopped at its port check before accessing that session. With the [alternate port settings](../README.md#alternate-ports), npm run demo:db started on 27149, npm run seed:demo created the fictional dataset and npm run dev started the API on 5087 and Vite on 5187. The harness generated temporary passwords in memory in place of interactive input.

Headless Edge signed in as the fictional admin, loaded the dashboard and opened INC-0030. After a comment and status changes, the [timeline](screenshots/07-activity-timeline.png) displayed **Resolution time** with a formatted value. Reopening preserved the same label in the prior resolution snapshot. No unexpected browser console or page errors were recorded.

## Phase 6 results

Codex ran the suite above, the production build and both lint checks successfully. At the root, client and server, npm ls --depth=0 and npm ci --dry-run --offline --no-audit succeeded. Each npm audit reported zero known vulnerabilities. This checked lockfile consistency and installed dependencies. A clean installation on another machine remains unverified.

The following were separate Playwright runs in headless Microsoft Edge, using npm run dev and disposable loopback databases. The browser harness ran during QA and is outside the Vitest suite.

| Area | Observed result |
| --- | --- |
| Accounts | Registration, CLI promotion, refresh, duplicate rejection, invalid credentials, login, logout and signed-out redirects passed. Reload sent one session, one summary and one recent list request. |
| Services and roles | Admin creation, editing, deactivation and reactivation worked. A member could claim work without seeing administrative controls. API tests cover unauthorized requests and historical links. |
| Incident lifecycle | Validated creation, failure recovery with retained input, one request on double submission, edits, search, filters, claiming, comment retry, resolution with required fields, duration, reopening, reassigning, deletion confirmation and exclusion. API tests cover illegal transitions. |
| Dashboard | Checked empty and populated views, filtered links and changes after writes. Compared persisted data with API metrics in Vitest. The [desktop overview](screenshots/03-dashboard.png) shows 10 active and 20 resolved. After resolving INC-0030, [analytics](screenshots/09-analytics.png) shows 9 active and 21 resolved. |
| Navigation | Pagination, sorting, recovery from page 900, mobile drawer, keyboard focus, Escape and dialog focus return passed. Blocked requests and database shutdown exercised recovery and availability messages. |
| Layout | Checked login, registration and ten workspace or fallback routes at 375, 768, 1366 and 1440 pixels. No horizontal page overflow detected. Checked chart sizes, desktop table cells, field labels and dialogs. No unexpected browser console or page errors recorded. |
| Demo | Launched the temporary database entry point on port 27019 and ran npm run seed:demo successfully. Captured ten numbered screenshots using a separate disposable instance at 1440 × 1120 and a 375 × 812 mobile viewport with full-page capture. |

Two failures were corrected. Some generated records initially fell outside the UTC trend window. The corrected data includes all 30 creations in the 30-day summary. Posting a comment and immediately advancing status exposed a stale version conflict (409). The detail controls now wait for refreshed data. Repeating the comment, status changes and resolution passed.

Checks did not cover live Atlas, deployed HTTPS, other browser engines, physical devices, screen readers or exhaustive visual overlap detection. The candidate still needs to review the implementation and verify it independently.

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
