# Resume PROBESH

Launcher audit after staging. Windows now opens the browser after startup and recognizes an existing demo. A cached page can detect a stopped server even if the computer is online. Verified the restart and reconnect flow in Brave and Chrome, local npm run verify and live loopback HTTP 200. Keep the interactive terminal open. Restart Start-Demo.cmd after a power cut.

01. Architecture proposal and offline bilingual GPA demo. Open public/index.html locally.
02. Offline demo catalogue with fixed Dhaka date 2026-12-21 and fictional evidence IDs. Try 3, 3.5 and 3 to see the revised maths requirement.
03a. Local TypeScript HTTP prototype and PostgreSQL migration. Use Node 26, npm ci, npm run check and npm test. Integration tests create an isolated PGlite database and synthetic sessions. Docker was unavailable.
03b. Synthetic ticket exchange, session issuance and logout, CSRF checks and local rate limits. See backend/README.md. Run npm run check and npm test. Checkpoint history lives on main while Windows HEAD still points to master. Compare working files with main using a temporary index populated by git read-tree main.
03c. Added configurable signed access-token exchange, restricted database roles and manual cleanup. Verified with synthetic keys and embedded PostgreSQL only. See backend/README.md. Live provider selection, standalone PostgreSQL verification and cleanup scheduling remain open.
03d. Connected bilingual synthetic profile UI. Run Start-Demo.cmd on Windows or npm run demo. The terminal prints a local URL and ticket. Press Enter there for another ticket. Data survives page reloads only while the server runs. Run npm run test:browser with Chrome installed alongside npm test and npm run check.
04a. Migration 005 and the student-owned plan API are committed at 69c6877. Cross-student reads and stale updates are covered by tests.
04b–d. Bilingual demo, Gate icon, two themes, search, shortlist, manual tracker, reminders, calendar and public offline shell implemented. Chrome checks are documented in README.md. Use only synthetic data. Restart an older demo process before testing the new version.
05a. Local API and browser hardening complete. Migration 006 requires transaction-local session scope and a restricted login. Browser demo uses a separate in-memory role. See backend/openapi.json. Run npm run verify for the short suite. The longer npm run test:steady is local only. No production rollout or real records.
05b. Verified the clean install, browser journey, rollback, snapshot restoration and official directory. Migration 007 limits what the maintenance role can read. The tested release code is 43a1dd2. See docs/phase-5.md, docs/operations.md and docs/sources.md for results and operating limits.

Staging 01. GitHub Actions run 50739321992 passed on revision 4a4b882 with isolated PostgreSQL 16.16, the HTTPS API and a real pg_dump/pg_restore round trip. See docs/staging.md. The runner was temporary and has stopped.

Next release decision. Keep applicant data out of the prototype. Persistent hosting, a domain, an identity-provider sandbox, upstream traffic filtering, review and operational ownership remain open. Do not infer partner authorization or production readiness from passing staging tests.

After interruption read this file and docs/architecture.md, inspect git status and git log main -1, preserve unfinished edits and rerun npm run verify. In the original Windows workspace HEAD can still point to an older master. Do not hard-reset the workspace. A fresh clone of GitHub main is the simplest independent recovery copy.
