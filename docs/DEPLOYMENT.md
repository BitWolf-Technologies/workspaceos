# Verified live deployment

Deployed and tested on 3 December 2026.

| Resource | URL / identity |
| --- | --- |
| Live application | https://workspaceos-web-760w.onrender.com |
| API health | https://workspaceos-api-760w.onrender.com/api/health |
| Same-origin API health | https://workspaceos-web-760w.onrender.com/api/health |
| Source repository | https://github.com/BitWolf-Technologies/workspaceos |
| Passing application CI | https://github.com/BitWolf-Technologies/workspaceos/actions/runs/47152447404 |
| Render Blueprint | https://dashboard.render.com/blueprint/exs-dc8pkn56e07s73dek3lg |
| Atlas project console | https://cloud.mongodb.com/v2/6b11981c602d29ae9f6fc815#/clusters |

## Infrastructure

- Source revision tested: `dce207b5700a2803a5d7aa85a42eafcdf0b27d25`.
- Render workspace: the owner-confirmed My Workspace. A separate `workspaceos` project/production environment contains `workspaceos-api-760w` and `workspaceos-web-760w`.
- Both Render web services use the Free compute plan in Singapore, Node.js 24.23.0 and the checked-in lockfile. Both reached `live`; Blueprint reached `in_sync`.
- Atlas has a dedicated WorkspaceOS project and `workspaceos-demo` Free cluster in AWS Singapore (`AP_SOUTHEAST_1`), running MongoDB 8.0.39 at verification time.
- A separate application database user has `readWrite` access only to `workspaceos` and is scoped to this cluster. Its generated password and authenticated URI are held only in the hosting secret configuration, never this repository.
- Atlas allows `74.220.60.0/24` and `74.220.52.0/24`, the Singapore egress ranges already configured for BIT-WOLF's regional services. No `0.0.0.0/0` database entry exists. These ranges are shared Render egress, not dedicated per-service IPs.
- Render generates SESSION_SECRET. Optional platform administrator credentials are intentionally not deployed, so no public platform administrator account exists.
- Migrations run before the API starts; indexes, permissions and plans were provisioned in Atlas. Individual visitors create isolated fictional sandboxes on demand.
- WEB_HOST and API_HOST are generated service-hostname references. Next.js proxies same-origin `/api` requests to the HTTPS API. Cookies were verified to include Secure, HttpOnly and SameSite=Lax.

## Executed live verification

- Direct API and same-origin proxy health: HTTP 200, `healthy`, database `connected`.
- Three live Playwright Chromium tests passed in approximately one minute: secondary business modules; main project/tenant/role/subscription/document workflow; mobile navigation/theme/overflow.
- Ten live API check groups passed: Atlas connectivity, anonymous access denial, demo provisioning/secure sessions, foreign CRUD/files/nested references, scoped search/exports/cache, independent visitors, staff/platform restrictions, persisted records/plan upgrade, CSRF and safe sandbox reset.
- GitHub Actions passed npm ci, lint, TypeScript, 15 unit/integration tests, API/web production builds and the three local production-browser journeys on Node.js 24.
- Initial API startup failed while the Atlas network allowlist was empty. After adding only the regional egress ranges, the API became healthy and all live checks passed; TLS verification remained enabled throughout.

## Demo access

Use **Try Live Demo** at the live application. The documented owner/manager/staff/viewer accounts all use the fictional password `WorkspaceDemo2026!`; they provision private visitor sandboxes. No real email or payment is sent.

## Operational limits

Free Render services can sleep after inactivity and take about a minute to wake. This is a public portfolio demonstration, not an always-on production SLA. The Atlas Free tier is resource limited and has no configured paid snapshot/PITR backup service. Private files and demo records persist in Atlas, not ephemeral Render storage.

The cleanup command is provided but a recurring hosting job has not been provisioned. Expired sandboxes lose access immediately; an operator must run `npm run db:cleanup` with the API's secret configuration or schedule it on an approved scheduler. Paid always-on compute, durable monitoring, backup/restore drills, branch protection and additional browser/device coverage remain production-hardening tasks.

The documentation-only release commit uses skip directives to avoid redeploying unchanged application code; the source revision above identifies the application actually tested. Docker execution and a Vercel deployment were not part of this Render deployment.
