# HTTP API

## GET /api/health

Public liveness check. Accepts no parameters or body. A running server responds with HTTP 200 and application/json.

```json
{
  "status": "ok",
  "message": "IncidentFlow backend is running"
}
```

This only checks the API process. Database availability is outside its scope. Unknown paths return HTTP 404 with `{"error":"Route not found"}`.

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```
