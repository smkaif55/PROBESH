# Resume PROBESH

01. Architecture proposal and offline bilingual GPA demo. Open public/index.html locally. Run node --test rules.test.js. Browser review pending.
02. Offline demo catalogue with fixed Dhaka date 2026-12-21 and fictional evidence IDs. Run node --test. Try 3, 3.5 and 3 to see the revised maths requirement. Browser review pending.
03a. Local TypeScript HTTP prototype and PostgreSQL migration. Use Node 26, npm ci, npm run check and npm test. Integration tests create an isolated PGlite database and synthetic sessions. Docker was unavailable.
03b. Next implement managed sign-in, session issuance and logout, CSRF protection and rate limits. Verify against a standalone PostgreSQL instance before connecting the UI. Keep this prototype off the public network.
04. Connect bilingual mobile UI, profiles, shortlist, tasks and reminders. Review branding against the SRS.
05. Verify security, accessibility, recovery and performance on owned staging. Select hosting and budget before deployment. No real student records in development.

After interruption read this file and docs/architecture.md, inspect git status and git log -1, preserve unfinished edits and rerun tests. Update this log and commit each tested slice. Local commits need a separate backup for disk failure.
