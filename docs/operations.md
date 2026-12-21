# Local operations and recovery

## Scope and responsibility

The developer running the local process owns demo support. Use synthetic data. The demo shares one temporary account. Ctrl+C or a power loss ends the session and loses its database by design. Git protects committed code only. Never commit a token, an environment file, a database archive or a screenshot showing a ticket.

## Support

- **Cannot sign in.** Check that the server terminal is still running, that the browser is on the exact loopback URL printed by the launcher and that cookies are enabled. Press Enter in that terminal for a fresh ticket. Use it once within five minutes. A server restart starts an empty demo.
- **Too many requests.** Wait for Retry-After. Shared users on a single IP share the fixed window. Do not disable quotas to work around an error.
- **Changes conflict.** A 409 indicates that the plan revision is stale. Reload, inspect the latest version and deliberately reapply the change. A 503 may indicate capacity or database failure. Check saved state before retrying a write.
- **Offline or stale page.** Reopen the loopback URL while the demo is running. Offline availability covers public assets only. For a stale installation, close other demo tabs and reopen. If necessary, remove site data for this exact local origin only after accepting sign-out and loss of cached assets.
- **Problem report.** Record OS, browser, commit, action, approximate time, route name and status. Use a private channel for suspected security issues. Never request a password, full browser trace, applicant record, ticket, cookie, connection URL or token. If no private channel is configured, keep the report local until the project owner sets one up.

## Repeat a release check

1. Start in a clean checkout of the candidate revision with Node 26, npm, Git and Chrome. Use `npm ci --ignore-scripts` and `npm run verify`. Run the separate 15-minute check with `npm run test:steady`. Do not run against a university or a shared service.
2. Preserve the commit, test summaries, versions and failed checks. The existing automation runs locally. It does not deploy, activate a paid service or send notifications.
3. Treat unauthorized cross-account access, secrets in logs, unexpected private cache entries, high severity dependency findings, broken recovery or unexplained errors as release blockers. Review the [OWASP ASVS baseline](https://owasp.org/www-project-application-security-verification-standard/) before independent assessment. No certification is implied.

## Roll back code without losing work

Stop the failed local process. Record the current commit and preserve uncommitted edits. Open a fresh clone beside the existing checkout. Select a previously tested commit using detached HEAD, install from its lockfile and run its own checks with disposable data. For the pre-Phase-5 demo, revision e2649aa supports npm run check, npm test and npm run test:browser. That revision lacks subsequent security changes. Use it only for comparing local synthetic behaviour. Do not reset a shared branch or force-push.

A database rollback is separate. Never pair the old unscoped server with migration 006. Keep the previous compatible app and schema together in isolation. For a standalone environment, take a protected, access-controlled backup before any migration, restore into a separate instance, verify roles, owner isolation, expired credentials and row counts, then switch only after review. If validation fails keep the previous compatible pair offline and investigate. Do not disable row policies. The embedded test in backend/recovery.test.mjs performs a synthetic backup, simulates a failed transaction, restores a fresh instance, removes restored sessions and tickets and verifies grades and task progress. Retain replay protections and invalidate pre-incident provider tokens before reopening. Managed backup schedules and recovery objectives have not been tested.

## Incident drill

1. For unexpected exposure stop the local service, close the demo tabs and preserve sanitized evidence. For a future hosted service restrict ingress and notify the designated incident owner. Revoke compromised credentials and sessions. Do not paste secret values into an issue.
2. For a traffic surge separate expected 429 responses from database saturation, slow queries and provider outages. Check latency, request volumes and 503 counts. Local controls are deliberately bounded. A hosted service would need upstream filtering, origin restrictions and coordinated quotas across replicas. Escalate network saturation to the hosting provider and temporarily suspend expensive operations.
3. Restore an isolated known-good release. Recheck owner separation, expiry, cache privacy, quota recovery, official destinations and write consistency. Record what happened, what data may have been exposed and the timeline. Follow the approved incident and legal review process before real users are notified.

## Required before a live release

Configure a separate staging origin, managed TLS, Secure cookies, strict origin and trusted proxy settings, private database networking, upstream DDoS protection, secrets management, operator MFA, centralized protected logs, alerts and restore drills. Choose a provider for the complete login and recovery flow and verify it in a sandbox. Establish an approved retention, deletion, consent and guardian process, independent assessment, official source editorial review and staffed incident contacts. Production traffic, real applicant records, live submissions and payments remain outside this demo.
