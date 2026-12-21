# Isolated staging

[Run 50739321992](https://github.com/smkaif55/PROBESH/actions/runs/50739321992) passed on 21 December 2026 for revision 4a4b882. The runner reported PostgreSQL 16.16. The migration, HTTPS, authentication, role separation and restore steps all passed and the cluster stopped. This evidence supersedes the standalone PostgreSQL gap in the original Phase 5 report for the tested configuration only.

The [private staging check](https://github.com/smkaif55/PROBESH/actions/workflows/staging.yml) runs on demand from main. The repository and Actions logs are public. The database and API exist only inside the temporary runner. No live institution, production credential, cloud account, persistent public website or external identity provider is required.

## Repeat

From GitHub Actions choose **Private staging check**, **Run workflow**, branch **main**. Alternatively run `gh workflow run staging.yml --ref main -R smkaif55/PROBESH`. Check the revision before dispatching. The workflow uses a read-only repository token, no retained checkout credentials and no uploaded artifacts. Avoid logging tokens, headers, SQL parameters and connection strings.

The runner installs locked packages with lifecycle scripts disabled. It checks npm advisories, type safety, application tests and the synthetic Chrome journey. The browser check uses the HTTP demo. The separate HTTPS test exercises the standalone server adapter with real PostgreSQL and synthetic identity keys.

## Isolation and recovery

- A temporary PostgreSQL cluster accepts Unix socket connections only in a private directory. SCRAM authentication protects the socket. The runner applies migrations 001 through 007 to a new database. It does not connect to an existing local or hosted database.
- The test creates an owner and separate runtime and cleanup logins. It checks that the owner cannot be used as the app, concurrent student records stay separate, stale plan writes are rejected and the cleanup account cannot select student IDs.
- A one-day certificate covers loopback. The client verifies it using a per-test trust anchor. No system trust store is changed. Two synthetic users exchange signed tokens. Checks include replay rejection, Secure cookie attributes, cross-origin write rejection and logout.
- The runner dumps its disposable database and restores it into a second database. It revokes restored sessions and tickets, verifies expected record counts and checks that the unscoped runtime cannot see student rows. The server stops at job exit and the runner is discarded.

## Launch boundary

This workflow has no deploy step. A persistent staging environment still needs a hosting target and budget, domain and origin policy, real identity-provider sandbox, encrypted database networking, controlled access, centralized alerts, restore drills and upstream DDoS filtering. The real applicant release remains gated by independent security and privacy reviews. See [operations](operations.md) before any rollout.
