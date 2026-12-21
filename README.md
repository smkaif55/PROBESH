# PROBESH · প্রবেশ

**Isolated staging passed** · [GitHub Actions evidence](https://github.com/smkaif55/PROBESH/actions/runs/50739321992) · [Repeat the staging checks](docs/staging.md)

Revision 4a4b882 passed a temporary HTTPS API exercise with PostgreSQL 16.16, including a second-database restore. The runner has shut down. The public repository does not host an applicant portal.

**Phase 5 local release** · [Verification and known risks](docs/phase-5.md) · [Operations](docs/operations.md) · [API contract](backend/openapi.json)

The clean release check passed 18 automated tests, a Chrome journey and a database restore drill. The higher-rate baseline hit the shared-address quota. Read the performance report before drawing conclusions about capacity. The project has no public deployment.

A bilingual admissions planner for Bangladesh. The local demonstration uses three fictional programmes, two sample universities and a fixed clock of 21 December 2026 at 09:00 in Dhaka. A separate searchable directory links to three real institutions. Their links are independent of the sample rules, deadlines and recommendations. No university receives an application.

## Run locally

On Windows, double-click Start-Demo.cmd. It opens the browser once the server is listening. Keep its terminal open for sign-in. If Brave shows ERR_CONNECTION_REFUSED after a restart, run the launcher again. An already cached catalogue can show Reconnect while the local process is unavailable. A second launch reuses the existing server. On a first visit without a running server, open public/index.html for offline comparison only.

Use Node 26 and run `npm ci` after cloning. Run `npm run demo` or open Start-Demo.cmd on Windows. Open http://127.0.0.1:3100/ and paste the single-use ticket printed in the terminal. Press Enter there for a fresh ticket. Use sample grades only. Stop with Ctrl+C.

All tickets on one demo server share a fictional student. The profile and plan survive reloads and sign-out until that process stops. A power cut clears this temporary database. Source checkpoints are separate. The demo uses in-memory PGlite. For standalone development read [the backend setup](backend/README.md) and apply migrations 001 through 007 in order.

## Try the planner

1. Enter 3.50, 4.00 and 4.50. Save the grades and check the individual conditions.
2. Shortlist Computer Science and Economics. Open Tracker, mark a step complete and set a one-day reminder for Computer Science. The reminder appears above the planner.
3. Open Calendar and select 5 January. The two sample exams overlap. Unshortlisting a programme hides its events and retains progress. Select Off in Tracker to disable reminders.
4. Switch languages or themes. After a successful online load the service worker can reopen the public catalogue offline. API responses and student data are excluded from the cache. Opening public/index.html directly also works for comparison.

Reminders appear only in the app and use the fixed demo clock. A corrected date replaces an older version and appears in enabled alerts. Conflicting revisions are withheld. There are no email, push or SMS deliveries. Calendar labels refer to simulated notices. Live rules, official deadline ingestion, real provider sign-in, durable hosting and upstream DDoS mitigation remain open.

## Verification

Use a Git checkout with Chrome installed and run `npm run verify`. It runs TypeScript checks, Node tests, Playwright with axe-core, local Web Vitals, a short workload, a pattern-based secret scan and npm audit. The advisory query requires internet access. Set PROBESH_SHOTS to 1 to save local screenshots. Run `npm run test:steady` separately for 15 minutes of paced local traffic. The harness cannot target a remote URL. Automated results do not establish full accessibility conformance.

For a failed check, private support request or lost session, see [operations and recovery](docs/operations.md). Review [source provenance](docs/sources.md) before changing a link. This is a local prototype. Never forward port 3100 or use it for real applicant data.

The Gate vector follows the supplied concept. Font subsets and their licenses are under public. The service worker caches only a fixed list of public resources. Update the cache name when changing the offline bundle.
