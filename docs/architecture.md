# Architecture

The root scripts run separate Vite and Express processes. Production must serve the client over HTTPS with an SPA fallback for browser routes and the API on the same site.

## Browser and session

1. BrowserRouter mounts AuthProvider. It asks GET /api/auth/me for the current user with Axios credentials enabled. A loading screen prevents redirects while the request is pending.
2. A 401 means the visitor is signed out. A network or database failure shows service checks and a manual retry. The client does not automatically replay POST requests.
3. PublicRoute redirects authenticated visitors away from login and registration. ProtectedRoute redirects guests to login. The dashboard displays the safe user profile returned by the API. No token is stored in localStorage.
4. Login and registration set the profile in React state. Logout waits for the server to clear the cookie before removing that profile. The browser checks the session again on reload.

## Server and database

The startup module loads server/.env outside test mode. Zod reports invalid field names without printing values. createApp builds Express independently of MongoDB startup. Health and readiness are available during connection attempts. Database-dependent auth routes require a successful readiness ping. Logout can still clear a cookie during an outage.

Mongoose uses five-second server selection and connection timeouts. Initial failures retry after ten seconds. The driver monitors established connections for recovery. Readiness checks the connection state and issues a two-second ping. SIGINT and SIGTERM stop retries, drain HTTP requests and close MongoDB with a ten-second shutdown deadline.

## User records

| Field | Rules |
| --- | --- |
| name | Trimmed, 2–60 characters |
| email | Validated, trimmed, lowercase, unique index |
| password | bcrypt hash excluded from normal queries and JSON serialization |
| role | member by default, or admin |
| isActive | Defaults to true |
| lastLogin | Updated after successful password login |
| createdAt and updatedAt | Managed by Mongoose |

Registration accepts a strict list of fields and always creates a member. The service checks for duplicates, waits for the unique index and maps a competing insert's duplicate-key error to HTTP 409. Passwords must contain at least eight characters, cannot consist entirely of whitespace and must fit in 72 UTF-8 bytes. The model hashes changed passwords in a save hook. Future password changes must use document save because query updates bypass that hook. See [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## Authentication and authorization

The controller sends only id, name, email, role and lastLogin. A signed HS256 JWT contains the user ID as subject and issued/expiry timestamps. The token and host-only cookie both expire after eight hours. The cookie uses HttpOnly, SameSite=Lax, Path=/ and Secure in production. Logout clears the same cookie options.

protect verifies the signature, algorithm and expiry, then loads the current active account from MongoDB. authorize checks the database role against the permitted roles and returns 403 on insufficient access. Use requireDatabase, protect and then authorize('admin') for a future admin-only resource. The test-only admin route exercises this chain's role check. Operators promote existing users through the [local CLI](../README.md#promote-an-administrator).

Helmet adds response headers. Credentialed CORS and an explicit Origin check allow only the configured frontend. Every write requires a matching Origin, including login and logout. This is the server's CSRF check alongside SameSite cookies. See [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html). JSON bodies are limited to 8 KB. Auth endpoints permit 120 requests per IP per minute with an additional combined 15 login and registration attempts per 15 minutes.

## Limitations

- Logout clears this browser's cookie. There is no server-side token revocation list. A previously copied valid token can remain valid until expiry unless the account is deactivated or deleted.
- Role changes apply on the next protected request. A dashboard left open keeps its last profile and connection results until refreshed.
- Rate limits are in process and reset on restart. Multi-instance deployment needs a shared store and correctly configured proxy trust.
- Email verification, account recovery and multi-factor authentication are outside Phase 3. A duplicate signup returns 409 and therefore reveals whether an email is registered.
