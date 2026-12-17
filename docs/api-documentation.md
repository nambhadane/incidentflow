# HTTP API

The example base URL is http://localhost:5000/api. Browser requests include credentials. POST requests require an Origin header matching CLIENT_URL exactly. Use application/json for registration and login. Responses use JSON and authentication responses disable caching.

## Endpoints

| Method and path | Success | Other outcomes |
| --- | --- | --- |
| GET /api/health | 200 with status ok and a liveness message | Independent of MongoDB |
| GET /api/ready | 200 with status ready | 503 with status unavailable |
| POST /api/auth/register | 201 with user and session cookie | 400 invalid fields, 409 duplicate |
| POST /api/auth/login | 200 with user and session cookie | 400 invalid fields, 401 invalid credentials or inactive user |
| GET /api/auth/me | 200 with current database profile | 401 missing, expired or invalid session, inactive or deleted account |
| POST /api/auth/logout | 200 and cookie cleared, including repeated calls | Works while MongoDB is unavailable |

Other responses include 403 for an untrusted origin or insufficient privileges, 404 for unknown routes, 413 for oversized bodies, 429 for rate limits and 503 for unavailable persistence. A 503 should prompt a manual retry once the service recovers.

## Registration

POST /api/auth/register with the following shape. Replace the password placeholder privately. Public requests containing role or any other unexpected field are rejected.

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.org",
  "password": "<your private password>"
}
```

Example 201 response body. The browser receives the session via Set-Cookie.

```json
{
  "user": {
    "id": "0123456789abcdef01234567",
    "name": "Alex Morgan",
    "email": "alex@example.org",
    "role": "member",
    "lastLogin": null
  }
}
```

## Login and profile

POST /api/auth/login accepts only the email and password.

```json
{ "email": "alex@example.org", "password": "<your private password>" }
```

Login returns the same profile shape with lastLogin set to an ISO timestamp. GET /api/auth/me takes no body. The browser sends the HTTP-only session cookie automatically. Incorrect credentials return HTTP 401.

```json
{ "error": "Invalid email or password." }
```

## Logout

POST /api/auth/logout requires no body. The browser applies the expired cookie sent with this response.

```json
{ "message": "Signed out." }
```

## Diagnostics

Check the liveness and readiness endpoints independently from PowerShell.

```powershell
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:5000/api/ready
```

PowerShell reports HTTP 503 as an error. Check database configuration and network access if it persists.
