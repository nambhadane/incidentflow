# AI development experience

## Code0 setup

Namrata Bhadane installed the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), opened the IncidentFlow workspace, reviewed the available AI provider settings and attempted authentication. Authentication and provider configuration issues prevented successful development use. **No Code0 development activities were completed.** The requested three to five Code0 examples remain outstanding.

## Development with OpenAI Codex

The following entries describe work performed with Codex. Namrata separately confirmed that she started the application successfully on her laptop. The automated tests, scripted browser checks and clean installation checks below were run by Codex.

| Development activity | Tool | Assistance received | Decision | Verification | Outcome |
| --- | --- | --- | --- | --- | --- |
| Initialize the MERN application | OpenAI Codex | Set up React, Vite, Express and root scripts. | Separate the Express app factory from process startup so Supertest can exercise routes directly. | Codex started both processes, checked health and built the client. | One development command runs the client and API. |
| Connect MongoDB and validate settings | OpenAI Codex | Added Zod configuration checks, Mongoose startup, retries and a readiness ping. | Keep liveness available during database outages and report invalid field names without their values. | Codex tested invalid configuration, disconnected readiness and document writes, reads, updates and deletion on temporary MongoDB. | Database-dependent requests return 503 when unavailable. |
| Authenticate and authorize users | OpenAI Codex | Implemented bcrypt hashing, signed cookie sessions, origin checks and role guards. | Check the current database account on protected requests and restrict promotion to a local operator command. | Codex tested duplicate registration, invalid sessions, role changes, permissions and throttling. | Member accounts cannot perform administrator-only operations. |
| Integrate incident management with React | OpenAI Codex | Connected forms, assignment, investigation notes, resolution, timelines and dashboard metrics to the API. | Embed events with each incident and use version checks for conflicting writes. | Codex tested simultaneous edits and claims, status rules, reopening, deletion and dashboard counts. Codex also exercised admin and member workflows in Edge. | The UI shows stored incident history and recalculated metrics. |
| Debug and refactor | OpenAI Codex | Reproduced a stale version conflict after a comment and found demo records outside the trend window. | Wait for refreshed data before enabling the next action and constrain fictional timestamps to the reporting window. | Codex repeated the comment-to-resolution flow, compared daily totals to stored records and reran all six suites. | The sequence passed and all 30 demo reports appeared in the 30-day trend. |

See [testing and debugging](testing.md) for the commands, observed results and coverage limits.
