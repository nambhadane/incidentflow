# Architecture

The root npm scripts delegate to the client and server packages. Concurrently runs both development servers and stops the other process when one exits.

## Browser

1. client/src/main.jsx loads Tailwind and mounts App. React Router maps / to Home.
2. ConnectionStatus requests /health using the Axios instance in services/api.js. The instance owns the API base URL and five-second timeout.
3. The component displays Connected only after a successful response with status equal to ok. It cancels an outstanding request on unmount and disables retries while checking.

## API

server/src/server.js loads environment variables and opens the listening socket. server/src/app.js configures Helmet, CORS, the health router and a JSON fallback. Keeping the listener separate lets Supertest exercise the same middleware without starting the development server.

The health router needs no database. Future routes can delegate input checks to validators, HTTP handling to controllers and business logic to services. Models will define MongoDB documents. Tests that write data will require an isolated database.
