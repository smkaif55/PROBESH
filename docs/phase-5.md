# PROBESH Phase 5 verification

**Decision on 21 December 2026 — ready for a local demonstration with fictional records. Hold public deployment and real student onboarding.** This review does not certify the application or its infrastructure. It does not authorize institutional actions.

## Evidence and scope

The clean install ran on Windows with Node 26.13.1, npm 11.20.0, Chrome 159.0.8154.108, Playwright Core 1.66.1 and PGlite 0.6.3. Revision 43a1dd2 includes migrations 001–007. Tests used disposable databases, locally generated signing keys and loopback HTTP. No third-party site received test traffic. Public admissions pages were read only for editorial verification.

| Check | Observed result | Boundaries |
| --- | --- | --- |
| Reproducible build | Clean local clone, locked install with lifecycle scripts disabled, strict TypeScript check, 18 Node tests and one Chrome journey passed | This exercises the demo and synthetic managed tokens. There is no live identity provider. |
| Database ownership | A role lacking session context read no profiles or plans. An update targeting another student affected zero rows. Stale writes returned 409. | Row policies protect application queries. Database credentials and privileged administrators still require independent controls. |
| Temporary credentials | Wrong issuer, client, audience, scope, signature, expired credentials and reused tokens rejected. Cleanup could not read grades or student IDs. | The cleanup role still has delete privileges. Protect it separately. No production sign-up, password recovery or staff MFA was exercised. |
| Browser privacy | Logout cleared the active tab and a second open tab. The cached shell contained no API paths. Offline reload showed no saved grades. | Reload tests do not cover every browser, browser extension or installed app state. |
| Resource controls | A synthetic stalled database admitted 32 operations, rejected excess work with 503 and recovered after release. Quota checks returned 429 and Retry-After. | A single process and a single network address. Internet-scale DDoS resistance was not measured. |
| Rollback | A temporary clone switched from 5a6e99d to Phase 4 e2649aa. Its 12 tests, type check and browser flow passed. The clone then returned to 43a1dd2 and passed the full short suite. | Source rollback only, each revision with its own temporary schema. |
| Restore | A failed transaction rolled back. A 4,500,087-byte synthetic snapshot restored into a new embedded database. The test removed sessions and tickets, verified grades, plan progress and roles in 210 ms. | The time excludes backup creation. No durable data, cloud storage, production restore or recovery objective was validated. |
| Dependency and secret checks | npm audit returned zero known advisories. The local pattern scan on the release clone covered 11 commits and 134 unique blobs with no matches. | Limited patterns on text content only. No guarantee of absence of vulnerabilities or leaked secrets. Scans do not include ignored files, external services or third-party code review. |
| Accessibility | Axe-core 4.14.1 found no selected WCAG 2.0/2.1 A/AA rule violations in the tested signed-out page, shortlist, tracker, Bengali calendar and Explore states. The test used keyboard navigation and checked mobile overflow. | No full WCAG 2.2 audit, assistive technology review, native device or cross-browser certification. |

## Load and latency

The harness creates a disposable loopback server and 500 entries in the session table. It rotates authenticated HTTP requests across the entries from one address. Session count, simultaneous HTTP requests and requests per second are different measures. The workload does not simulate 500 simultaneous page loads or geographically distributed users.

| Workload | Observations |
| --- | --- |
| Baseline before the row-policy changes | 60 waves of 25 queries spaced 15 seconds apart, followed by 50 at 900 seconds. 1,535 of 1,550 succeeded. 15 writes returned 429, so this baseline failed the zero-error check. Successful p95 was 34.7 ms for reads, 38.9 ms for writes and 33.0 ms in the burst. |
| Row-secured 15-minute run | 500 active synthetic sessions rotated through 60 waves of 20 requests at 15-second intervals, then 40 simultaneous requests at 900 seconds. All 1,240 succeeded. The 960 reads measured 26.3 ms p95, 240 writes 27.0 ms and 40 burst requests 49.8 ms. This run used migration 006. The subsequent migration 007 changes the cleanup role only and was included in the clean short suite. |
| Clean checkout short check | Two waves of 20 and a final 40. No errors. The 32 reads measured 35.5 ms p95, 8 writes 42.8 ms and the burst 37.5 ms. |

The shared address budget is 120 requests per fixed minute, including resources and health requests. Login additionally allows five attempts per minute. Adjacent waves can bunch at a window boundary. The later workload reserves headroom instead of weakening limits. A campus network may place many students behind one public IP. Tune a combination of account, route and network limits in authorized staging before launch. The p95 targets are 250 ms for reads and 750 ms for writes. This prototype has no production cache layer, upstream filtering or replicated database.

## Browser measurements

Values below are the maximum from three fresh Chrome contexts per width on the same machine. The Web Vitals library measured the signed-out shell and scripted catalogue interactions with reduced motion. These lab readings cannot establish population percentiles.

| Viewport | LCP | INP | CLS |
| --- | ---: | ---: | ---: |
| 360 × 900 | 384 ms | 48 ms | 0.015 |
| 1280 × 900 | 76 ms | 32 ms | 0.036 |
| Local budget | 2,500 ms | 200 ms | 0.1 |

An earlier mobile run measured CLS 0.964. Empty initial navigation and a late sign-in panel moved the page. The HTML now provides the initial layout and label text. The theme switch also avoids the low-contrast transition caught by the initial automated scan.

## Security design and remaining risk

- The local server validates Host and Origin, checks a custom header on cookie writes, bounds headers and JSON bodies, validates allowed fields and uses bound SQL parameters. HTTP-only, same-site session cookies expire at most 30 minutes after exchange. Local HTTP omits Secure. This configuration must stay on loopback.
- The API independently filters records by session and the database applies transaction-local row policies to grades and plans. The standalone entrypoint rejects a privileged or unmigrated role. The standalone pg connection pool has not been tested against a running external PostgreSQL instance. Docker Desktop was unavailable and starting it risked resuming unrelated workloads.
- The managed server emits only an allowlisted route, status and elapsed time per response. No centralized collector, immutable audit storage, alerts or response team is active. The demo prints a one-use ticket intentionally. Protect the terminal.
- Each instance limits socket count, request duration, concurrent database operations and per-IP requests. A hosting provider must absorb network floods upstream, restrict direct origin access and validate coordinated controls. Never expose the local demo port.
- Public documents, eligibility rules, source corrections and notifications require review before live use. The [source directory](sources.md) covers institutional destinations only. Duplicate versions are suppressed, conflicting revisions withheld and withdrawn events removed in fixtures. The fixed-clock alerts are in-app only.
- A live release needs independent security and privacy review, managed identity and recovery, user consent and deletion handling, standalone database tests, encrypted durable backup and restore, monitored staging, TLS, secure cookie configuration, protected secrets, provider traffic filtering and a documented operating budget. See [operations](operations.md) for the recovery drill and incident procedure.

## References

The review used the [OWASP header guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html), [OWASP denial-of-service guidance](https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html) and [Web Vitals definitions](https://web.dev/articles/vitals). These are reference materials, not endorsements.
