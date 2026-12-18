# Development checklist

- [x] **1. Foundation** — React, Vite, Tailwind, Express, API status, root scripts, tests and initial documentation.
- [x] **2. Persistence** — Validate configuration with Zod, connect Mongoose, handle startup errors and verify writes in an isolated test database.
- [x] **3. Authentication** — Registration, login, logout, password hashing, HTTP-only JWT cookies, rate limits, protected routes and admin/member permissions.
- [x] **4. Workspace APIs** — Service management, atomic incident numbers, team permissions, assignments, search, pagination, investigation comments, resolution, reopening, soft deletion and activity history.
- [x] **5. Incident and service frontend** — Build service administration, incident lists, filters, detail and editing forms, claiming, assignments, comments, timeline, resolution, reopening and confirmed deletion. Handle stale edits and unavailable services.
- [x] **6. Analytics and dashboard (delivered in Phase 5)** — Aggregate totals, active, critical and resolved counts, mean time to resolution, trends, severity and status distributions. Chart results and show recent incidents.
- [ ] **7. Workflow testing and polish** — Check access controls, validation, database behavior, responsive navigation, keyboard access, skeletons, empty states, errors, dialogs and notifications.
- [ ] **8. Submission** — Update screenshots and setup instructions, document limitations and 3–5 verified Code0 activities, review implementation and confirm public repository access before sharing.

Add tests and record actual Code0 use throughout development.
