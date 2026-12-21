# Local profile API

Run `npm ci`, `npm run check` and `npm test` from the root. Tests apply 001.sql in memory and exercise HTTP on loopback. No credentials are required.

For standalone development apply 001.sql once to an empty local PostgreSQL database as migration owner. Grant a separate runtime role SELECT on sessions and SELECT, INSERT, UPDATE on profiles. Set DATABASE_URL in the process environment for that role. Run `node backend/server.mts`. GET /api/v1/health on 127.0.0.1 port 3100 reports process liveness only.

GET and PUT /api/v1/me/profile use opaque bearer sessions. Only tests issue tokens. The database stores their SHA-256 digests. PUT accepts JSON such as `{"ssc":350,"hsc":425}` in hundredths of a grade point. GET returns null grades until first save. Ownership comes from the session within each SQL statement. Never use real student data here.

This prototype uses Node HTTP and parameterized SQL to test the boundary before framework integration. It has no public authentication flow, upstream traffic controls or production hosting.
