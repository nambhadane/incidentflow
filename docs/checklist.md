# Development checklist

- [x] **1. Foundation** — React, Vite, Tailwind, Express, API status, root scripts, tests and initial documentation.
- [ ] **2. Persistence** — Validate configuration with Zod, connect Mongoose, handle startup errors and verify writes in an isolated test database.
- [ ] **3. Authentication** — Registration, login, logout, password hashing, HTTP-only JWT cookies, rate limits, protected routes and admin/member permissions.
- [ ] **4. Services and incidents** — Manage services, link incidents, generate readable IDs, support create, list, detail, edit, authorized deletion with confirmation, assignment, search, filters and pagination. Support P1 Critical through P4 Low.
- [ ] **5. Investigation and resolution** — Track Open → Investigating → Identified → Monitoring → Resolved. Record assignment and status changes, comments, authors and timestamps. Capture root cause, resolution notes, preventive actions and resolution duration.
- [ ] **6. Analytics and dashboard** — Aggregate totals, active, critical and resolved counts, mean time to resolution, trends, severity and status distributions. Chart results and show recent incidents.
- [ ] **7. Workflow testing and polish** — Check access controls, validation, database behavior, responsive navigation, keyboard access, skeletons, empty states, errors, dialogs and notifications.
- [ ] **8. Submission** — Update screenshots and setup instructions, document limitations and 3–5 verified Code0 activities, review implementation and confirm public repository access before sharing.

Add tests and record actual Code0 use throughout development.
