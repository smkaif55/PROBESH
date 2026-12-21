# PROBESH R1 proposal

Checkpoint one runs offline. Only public/ contains web assets. Grades stay in page memory. The fictional rule is for testing only.

## Production design
Browser → managed DDoS filtering and CDN → restricted origin → Next.js mobile web and NestJS /api/v1 → PostgreSQL. A modular monolith keeps transactions and deployment simple. Use Prisma migrations and OpenAPI.

- Catalogue editors record programme, official URL, cycle, evidence and Asia/Dhaka validity dates. Independent reviewers publish immutable rule versions. Withdraw disputed or expired records and invalidate caches.
- Matching returns reasons, missing fields and rule version. Flag unsupported qualifications for review. Recompute saved results server-side. A match never guarantees admission.
- Use managed identity, staff MFA, secure HttpOnly SameSite cookies, CSRF checks and session revocation. Scope every profile, shortlist and task query to the authenticated owner. Test cross-account denial. Audit staff actions. Minimize fields and support deletion.
- Save reminders with tasks in a transactional outbox. Deduplicate by student, event version and channel. Check consent and withdrawals before delivery. Bound retries.

## Release controls
Cache only public snapshots. Private responses use no-store. Restrict origin ingress to authenticated edge traffic. Cap body size, timeouts, concurrent work, database pools and account/IP rates. Return 429 on quota exhaustion. Monitor saturation, 5xx and latency without logging grades or tokens. During floods engage upstream filtering, shed expensive requests and serve dated public snapshots with stale warnings.

Require TLS, secret management, least privilege database roles, encrypted backups and restore drills. Stage compatible migrations and retain previous builds for rollback. Verify dependency and secret scans, authorization, accessibility and owned staging load tests before launch. Require privacy and independent security review before real data. No payments or institutional submission in R1.
