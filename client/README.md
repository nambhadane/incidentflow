# IncidentFlow client

The React frontend uses Vite, React Router and Axios. Start both the API and the client from the repository root using the [installation and demo instructions](../README.md#installation).

Routes live in [App.jsx](src/App.jsx). [AuthContext](src/context/AuthContext.jsx) restores the session and [useWorkspace](src/hooks/useWorkspace.js) manages reads and mutations. The [API client](src/services/api.js) sends the session cookie with requests.

From this directory, run `npm run lint` to check the client or `npm run build` to generate `dist/`. Only use public values in Vite settings.
