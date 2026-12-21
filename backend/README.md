# Local profile API

Open http://127.0.0.1:3100/ after starting the demo and paste the terminal ticket into the sign-in box. Press Enter in the terminal for another ticket. Use fictional grades only. All local ticket holders share a single demo student. Stop with Ctrl+C. Opening public/index.html directly keeps the comparison tool offline without profile controls.

Apply 004.sql after the first three migrations for optional maths grade storage. PUT replaces all grades and clears maths if omitted. Run `npm run test:browser` with Chrome installed for the end-to-end demo check.

Run `npm ci`, `npm run check` and `npm test` from the root. Tests apply 001.sql in memory and exercise HTTP on loopback. No credentials are required.

Run `npm run demo` for an ephemeral synthetic account. The console prints a five-minute single-use ticket. Exchange it with POST /api/v1/login using Authorization Bearer, Origin http://127.0.0.1:3100 and X-Probesh set to 1. Keep the returned HttpOnly cookie. Cookie writes and POST /api/v1/logout require the same Origin and X-Probesh headers. Logout revokes the current session. Restarting the demo discards all data.

For standalone tests apply 001.sql through 007.sql once in order to an empty dedicated PostgreSQL cluster as migration owner with CREATEROLE. Use distinct non-owner login accounts inheriting only probesh_api for DATABASE_URL and probesh_cleanup for CLEANUP_DATABASE_URL. Keep the cleanup credential out of the server process. Run `npm run prune:sessions` separately to delete up to 500 expired rows per table per invocation. Scheduling is pending.

Migration 007 limits the cleanup role to reading digests and expiration times in the three temporary credential tables. The cleanup job checks its role before executing. Its DELETE permission still covers those tables, so protect and rotate its credential separately.

Migration 006 enforces row policies on plans and profiles. The server checks the runtime role before listening. It binds the first SQL parameter as the session digest only inside the current transaction. Every query on those two tables must keep that contract. The application still filters by owner explicitly. The runtime role has broad session access, so database credential compromise remains a separate risk. Do not grant the demo role in standalone environments.

The local API description is [openapi.json](openapi.json). Regenerate with `node backend/contract.mjs` after editing the contract. Tests check drift, schema constraints, negative responses and selected authenticated operations. The health endpoint reports process liveness only. A 200 there does not certify database readiness.

Run `node backend/server.mts` with AUTH_ISSUER, AUTH_JWKS_URL (trusted HTTPS endpoints), AUTH_AUDIENCE and AUTH_CLIENT_ID. Only configure a provider issuing user-only RS256 at+jwt access tokens with probesh:profile scope and unique jti. Map issuer and subject to a synthetic student via the migration owner. Never link by email. Exchange a fresh token once via the login request above in place of the demo ticket. The server rejects demo tickets. Local logout does not end the provider session. Provider selection, browser authorization flow and live provider tests remain open.

GET and PUT /api/v1/me/profile accept the session cookie or bearer session. The database stores their SHA-256 digests. PUT accepts JSON such as `{"ssc":350,"hsc":425}` in hundredths of a grade point. GET returns null grades until first save. Ownership comes from the session within each SQL statement. Never use real student data here.

The synthetic demo uses local HTTP. The standalone server requires TLS_CERT_FILE and TLS_KEY_FILE, binds only to https://127.0.0.1:3100 and accepts the exact matching origin. The certificate must cover 127.0.0.1 and be trusted by the client. It sets a Secure, HttpOnly, SameSite=Strict, host-only cookie with path /. After sign-in, bearer sessions are disabled in this HTTPS mode. The standalone API does not serve the demo interface. Do not forward the port or put the current configuration behind a proxy.

Per-process limits allow 120 requests and five login requests per socket IP per fixed minute. Restart clears counters. See [staging](../docs/staging.md) for the isolated runner procedure.

This prototype uses Node HTTP and parameterized SQL to test the boundary before framework integration. It has no public authentication flow, upstream traffic controls or production hosting.
