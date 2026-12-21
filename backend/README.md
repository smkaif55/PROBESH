# Local profile API

Run `npm ci`, `npm run check` and `npm test` from the root. Tests apply 001.sql in memory and exercise HTTP on loopback. No credentials are required.

Run `npm run demo` for an ephemeral synthetic account. The console prints a five-minute single-use ticket. Exchange it with POST /api/v1/login using Authorization Bearer, Origin http://127.0.0.1:3100 and X-Probesh set to 1. Keep the returned HttpOnly cookie. Cookie writes and POST /api/v1/logout require the same Origin and X-Probesh headers. Logout revokes the current session. Restarting the demo discards all data.

For standalone development apply 001.sql then 002.sql once to an empty local PostgreSQL database as migration owner. Grant a separate runtime role SELECT, INSERT, DELETE on sessions, SELECT and DELETE on login_tickets and SELECT, INSERT, UPDATE on profiles. Set DATABASE_URL in the process environment for that role. Run `node backend/server.mts`. GET /api/v1/health on 127.0.0.1 port 3100 reports process liveness only.

GET and PUT /api/v1/me/profile accept the session cookie or bearer session. The database stores their SHA-256 digests. PUT accepts JSON such as `{"ssc":350,"hsc":425}` in hundredths of a grade point. GET returns null grades until first save. Ownership comes from the session within each SQL statement. Never use real student data here.

Local HTTP only. The cookie omits Secure for loopback. Require HTTPS and Secure before hosting. Per-process limits allow 120 requests and five login requests per socket IP per fixed minute. Restart clears counters. Do not put this behind a proxy as configured.

This prototype uses Node HTTP and parameterized SQL to test the boundary before framework integration. It has no public authentication flow, upstream traffic controls or production hosting.
