# Resume PROBESH

01. Architecture proposal and offline bilingual GPA demo. Open public/index.html locally. Run node --test rules.test.js. Browser review pending.
02. Offline demo catalogue with fixed Dhaka date 2026-12-21 and fictional evidence IDs. Run node --test. Try 3, 3.5 and 3 to see the revised maths requirement. Browser review pending.
03a. Local TypeScript HTTP prototype and PostgreSQL migration. Use Node 26, npm ci, npm run check and npm test. Integration tests create an isolated PGlite database and synthetic sessions. Docker was unavailable.
03b. Synthetic ticket exchange, session issuance and logout, CSRF checks and local rate limits. See backend/README.md. Run npm run check and npm test. Checkpoint history lives on main while Windows HEAD still points to master. Compare working files with main using a temporary index populated by git read-tree main.
03c. Added configurable signed access-token exchange, restricted database roles and manual cleanup. Verified with synthetic keys and embedded PostgreSQL only. See backend/README.md. Live provider selection, standalone PostgreSQL verification and cleanup scheduling remain open.
03d. Connected bilingual synthetic profile UI. Run Start-Demo.cmd on Windows or npm run demo. The terminal prints a local URL and ticket. Press Enter there for another ticket. Data survives page reloads only while the server runs. Run npm run test:browser with Chrome installed alongside npm test and npm run check.
04a. Migration 005 and the student-owned plan API are committed at 69c6877. Cross-student reads and stale updates are covered by tests.
04b–d. Bilingual demo, Gate icon, two themes, search, shortlist, manual tracker, reminders, calendar and public offline shell implemented. Chrome checks are documented in README.md. Use only synthetic data. Restart an older demo process before testing the new version.
05a. Local API and browser hardening complete. Migration 006 requires transaction-local session scope and a restricted login. Browser demo uses a separate in-memory role. See backend/openapi.json. Run npm run verify for the short suite. The longer npm run test:steady is local only. No production rollout or real records.
05b. Finish the release notes, check timing and recovery evidence, and review remaining hosting constraints before any public launch.
04. Connect bilingual mobile UI, profiles, shortlist, tasks and reminders. Review branding against the SRS.
05. Verify security, accessibility, recovery and performance on owned staging. Select hosting and budget before deployment. No real student records in development.

After interruption read this file and docs/architecture.md, inspect git status and git log -1, preserve unfinished edits and rerun tests. Update this log and commit each tested slice. Local commits need a separate backup for disk failure.
