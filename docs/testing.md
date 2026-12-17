# Verification

Run from the repository root with dependencies installed.

| Check | Phase 1 result |
| --- | --- |
| `npm test` | 2 passed. Health response status, content type and body matched. Unknown route returned JSON and 404. |
| `npm run lint` | Passed without warnings |
| `npm run build` | Vite produced client/dist |
| `npm run dev` | Both servers started together. Frontend returned 200 and the API returned the documented JSON. |
| Edge browser | Connected at 1440 × 900. At 375 × 812, blocking the request showed Unavailable. Retrying after unblocking restored Connected. |

## Repeat the browser check

1. Open http://localhost:5173 with both services running. Confirm Connected and a local timestamp.
2. Use browser developer tools to block requests matching `*/api/health` and click **Check again**. Expect Unavailable and a retry button.
3. Unblock the URL and retry. Expect Connected and a refreshed timestamp.

The browser check was performed separately from the committed API tests. Status reflects the latest check and can become stale. There is no polling or database check. Database tests will begin with persistence and use a separate test database.
