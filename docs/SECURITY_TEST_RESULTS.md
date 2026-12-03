# Executed security and QA results

Verified locally on 1 December 2026 using Node.js 26.13.0, Next.js 16.4.6, React 19.3.1, Mongoose 9 and a real MongoDB 7.0.24 single-node replica set. Deployment targets Node.js 24 LTS; GitHub Actions is configured to repeat verification on that version.

| Check                                         | Result                                        |
| --------------------------------------------- | --------------------------------------------- |
| Vitest / Supertest                            | 15 tests passed                               |
| Playwright Chromium desktop journey           | Passed                                        |
| Playwright Chromium mobile journey, 390 × 844 | Passed                                        |
| TypeScript, web and API                       | Passed                                        |
| ESLint                                        | Passed, zero warnings                         |
| Production builds, Express and Next.js        | Passed                                        |
| Production dependency audit                   | 0 known vulnerabilities reported by npm audit |
| Render Blueprint official JSON Schema         | Passed                                        |
| Compose and GitHub Actions YAML parse         | Passed                                        |

## Verified boundaries

- Anonymous business requests return 401. Missing CSRF and unexpected Origin return 403.
- Unverified organization switching is rejected; supplied mutation tenant fields fail strict validation.
- Foreign project detail/update/delete return 404. Foreign customer/project relationships on projects, tasks, invoices and documents are rejected.
- Foreign private file downloads and invitation acceptance return 404.
- Tenant search, complete JSON exports and dashboard responses exclude other organizations’ records; responses are `no-store, private`.
- Two visitors with identically named businesses cannot access each other’s records or switch to their organization identifiers.
- Staff cannot create projects, invite members or change subscription plans. Viewers cannot write tasks or export. Both can read authorized records.
- Ordinary demo users cannot use platform administration. Separately configured platform credentials can read aggregate metadata, with no individual tenant names/business records exposed.
- Invalid platform passwords fail; logout revokes the session. Role references populate actual Permission records.
- File MIME signatures are checked and private attachments download the original bytes without exposing contents in list responses.
- Two concurrent requests for the last project slot produce exactly one success and one 409. Upgrading releases higher limits; a downgrade exceeding current usage fails.
- A Starter workspace already at five members cannot accept another invitation. After upgrading, acceptance succeeds once and duplicate acceptance fails. Owner membership cannot be downgraded.
- Invoice numbers are tenant-unique; fractional monetary amounts fail; deleting a referenced customer fails. Project deletion cascades linked tasks and updates usage.
- Concurrent customer deletion/project creation cannot commit a dangling foreign reference.
- New organization provisioning creates a valid, empty workspace. Reset deletes only the current visitor sandbox and invalidates its session; another visitor remains usable.

## Browser journey

The desktop test signs in without registration, creates a project through the UI, finds it in the project search, switches from Apex to Vertex, sends the real cross-tenant project request, observes HTTP 404, lowers to Staff and observes unavailable project creation, restores Owner, switches to Apex, confirms a simulated Professional upgrade, checks the 100-project ceiling, uploads a private text document and returns to the live dashboard.

The mobile test verifies the overview, sidebar navigation, customer search, dark mode and no horizontal document overflow at a 390-pixel viewport. Screenshots are generated into ignored `.demo/`; Playwright failures retain traces/screenshots in ignored `test-results/`.

## Limits of this evidence

The additional business workflow browser test passed: customer and invoice creation, task creation/editing, subscription upgrade, simulated invitation acceptance, command search, notification read state, account profile update, report data and sandbox reset through confirmation. **All three Chromium tests passed against the final production build (49.5 seconds total).**

These are application-level automated checks and visual inspection, not an independent penetration test or security certification. Chromium desktop/mobile were tested; Safari/Firefox and physical devices were not. Docker builds, an alternative Vercel deployment and production backup/restore drills remain unverified. The initial large MongoDB download timed out; local database tests used the available MongoDB 7.0.24 executable.

## Live Render/Atlas verification — 3 December 2026

GitHub Actions passed the full quality pipeline on Node.js 24. Render web/API are live and Atlas is connected. All three browser journeys passed against https://workspaceos-web-760w.onrender.com in approximately one minute. Ten direct live API check groups passed, including Secure/HttpOnly/SameSite cookies, cross-tenant CRUD/private file/nested reference rejection, search/export/cache isolation, independent visitors, staff/platform authorization, CSRF, plan simulation and visitor-isolated reset. See [DEPLOYMENT.md](DEPLOYMENT.md) for the exact application revision, CI run, resources, network controls and limits.
