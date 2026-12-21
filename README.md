# PROBESH · প্রবেশ

A bilingual admissions planner for Bangladesh. This local demonstration uses three fictional programmes, two sample universities and a fixed clock of 21 December 2026 at 09:00 in Dhaka. No university receives an application.

## Run locally

Use Node 26 and run `npm ci` after cloning. Run `npm run demo` or open Start-Demo.cmd on Windows. Open http://127.0.0.1:3100/ and paste the single-use ticket printed in the terminal. Press Enter there for a fresh ticket. Use sample grades only. Stop with Ctrl+C.

All tickets on one demo server share a fictional student. The profile and plan survive reloads and sign-out until that process stops. A power cut clears this temporary database. Source checkpoints are separate. The demo uses in-memory PGlite. For standalone development read backend/README.md and apply migrations 001 through 005 in order.

## Try the planner

1. Enter 3.50, 4.00 and 4.50. Save the grades and check the individual conditions.
2. Shortlist Computer Science and Economics. Open Tracker, mark a step complete and set a one-day reminder for Computer Science. The reminder appears above the planner.
3. Open Calendar and select 5 January. The two sample exams overlap. Unshortlisting a programme hides its events and retains progress. Select Off in Tracker to disable reminders.
4. Switch languages or themes. After a successful online load the service worker can reopen the public catalogue offline. API responses and student data are excluded from the cache. Opening public/index.html directly also works for comparison.

Reminders appear only in the app and use the fixed demo clock. There are no email, push or SMS deliveries. Calendar labels refer to simulated notices. Official source verification, live event updates, provider sign-in, durable hosting and upstream DDoS mitigation remain open.

## Verification

Run `npm run check`, `npm test` and `npm run test:browser` with Chrome installed. Set PROBESH_SHOTS to 1 to save local screenshots. The browser test covers ticket login, Bengali input, grade validation, search, plan changes, keyboard navigation, conflict filtering, opt-out, logout and offline reload. It checks Explore with axe-core at 360 and 1280 pixels in both themes. Automated results do not establish full accessibility conformance.

The Gate vector follows the supplied concept. Font subsets and their licenses are under public. The service worker caches only a fixed list of public resources. Update the cache name when changing the offline bundle.
