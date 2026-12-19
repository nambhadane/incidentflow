# Testing and debugging

The automated checks and browser sessions below were run by Codex. Independent review of individual workflows has not been reported.

## Strategy

Vitest unit tests exercise the environment parser. Supertest sends HTTP requests through Express middleware, controllers and services. Database tests use real Mongoose operations on local disposable MongoDB processes. Separate Playwright checks in headless Microsoft Edge cover rendered pages, forms and navigation. The browser harness is separate from the repository's npm test command.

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

The final Windows run used Node.js 22.12.0 and npm 11.5.2. All 96 tests passed in 26.00 seconds. The Vite production build, frontend Oxlint and backend Oxlint each exited with code 0.

## Clean installation and demo

The initial launch in the working directory stopped because Vite detected another dev server for that project. Codex left that session running and copied tracked files into a new temporary directory without dependencies, local data or private configuration. The three [installation commands](../README.md#installation) succeeded. Each npm install audit reported zero known vulnerabilities.

Codex ran `npm run demo:db`, `npm run seed:demo` and `npm run dev` using the [alternate ports](../README.md#alternate-ports) with generated temporary credentials. Both health and readiness returned HTTP 200.

| Final check | Observed result |
| --- | --- |
| Browser | The fictional admin signed in through the form and the dashboard displayed INC-0030. The resolved detail page showed Resolution time with no horizontal overflow at 375, 768, 1366 and 1440 pixels. No page exceptions were recorded. |
| Authenticated API requests through Playwright | Member login succeeded. Creating a service and deleting an incident as that member each returned 403. |
| Reporting and search | The admin created INC-0031 and assigned it to the member. Combined title, P1, Open and Staging filters returned only that report. |
| Workflow | Skipping directly to Monitoring returned 400. The assignee advanced through Investigating, Identified and Monitoring, then resolved with a root cause and resolution notes. |
| Dashboard summary | Total, active, resolved and unresolved P1 counts changed from 30/10/20/2 to 31/11/20/3 after creation and 31/10/21/2 after resolution. |

The [screenshots](../README.md#screenshots) illustrate a separate demo run where an existing incident was resolved. No new incident was added in that gallery.

## Earlier browser regression checks

| Area | Observed result |
| --- | --- |
| Accounts | Registration, CLI promotion, refresh, duplicate rejection, invalid credentials, login, logout and signed-out redirects passed. Reload sent one session, one summary and one recent list request. |
| Services and roles | Admin creation, editing, deactivation and reactivation worked. A member could claim work without seeing administrative controls. API tests cover unauthorized requests and historical links. |
| Incident lifecycle | Validated creation, failure recovery with retained input, one request on double submission, edits, search, filters, claiming, comment retry, resolution with required fields, duration, reopening, reassigning, deletion confirmation and exclusion. API tests cover illegal transitions. |
| Dashboard | Checked empty and populated views, filtered links and changes after writes. Compared persisted data with API metrics in Vitest. The [desktop overview](screenshots/03-dashboard.png) shows 10 active and 20 resolved. After resolving INC-0030, [analytics](screenshots/09-analytics.png) shows 9 active and 21 resolved. |
| Navigation | Pagination, sorting, recovery from page 900, mobile drawer, keyboard focus, Escape and dialog focus return passed. Blocked requests and database shutdown exercised recovery and availability messages. |
| Layout | Checked login, registration and ten workspace or fallback routes at 375, 768, 1366 and 1440 pixels. No horizontal page overflow detected. Checked chart sizes, desktop table cells, field labels and dialogs. No unexpected browser console or page errors recorded. |

## Debugging record

- **Stale version after a comment.** An immediate status change sent the previous version and returned 409. The detail page now waits for both the record and timeline to refresh. Repeating the comment and resolution sequence passed.
- **Demo trend boundary.** Some generated timestamps fell outside the 30 UTC dates in the summary. Adjusting the offsets brought all 30 creations into the window. The seed test compares each day's totals with stored documents.
- **CLI timeouts.** Earlier repeat runs exceeded five seconds for promotion and 15 seconds for two service seed calls. Each child process now has a 15-second limit. The enclosing tests allow 20 and 35 seconds respectively. Vitest uses at most two workers to reduce simultaneous database startups.
- **Concurrent changes.** The workspace suite checks simultaneous incident creation, competing edits and claims, and parallel comments. Competing versioned writes yield one success and one conflict. Both append-only comments persist.

## Reproduce the browser checks

1. Follow the [quick demo](../README.md#quick-demo). Use separate browser profiles for the administrator and a member.
2. Verify that the admin sees 30 reports and 10 active incidents. Create a staging incident, assign it to the member and search for its number with severity and environment filters.
3. As the assignee, add a note and follow each status step. Resolve with a root cause and notes. Check the activity history and updated counts.
4. Reopen as admin and check that the previous resolution remains visible. Confirm that the member cannot delete the incident or create services.
5. Repeat navigation at 375, 768, 1366 and 1440 pixels. Check the drawer, keyboard focus, dialog dismissal with Escape, chart sizing and page overflow.

## Coverage limits

No personal Atlas database was used. Live Atlas connectivity, hosted HTTPS, other browser engines, physical mobile devices, screen readers and multi-server operation remain unverified. A temporary copy on the same Windows machine does not establish compatibility with another operating system.
