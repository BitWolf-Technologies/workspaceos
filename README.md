# WorkspaceOS

A functional multi-tenant SaaS demonstration for BIT-WOLF. Three independent fictional businesses share one application and MongoDB database while server-side authorization isolates their records. This repository contains a Next.js web app and a separate Express API, ready to configure for Vercel, Render and MongoDB Atlas.

**Live:** [Try WorkspaceOS](https://workspaceos-web-760w.onrender.com) · [API health](https://workspaceos-api-760w.onrender.com/api/health) · [Deployment and live test report](docs/DEPLOYMENT.md). The web app and API are deployed on Render, with the database on MongoDB Atlas. Free instances may take about a minute to wake after inactivity.

## Start locally

Requires Node.js 24 LTS and npm. No Flutter/mobile app is included because this is a responsive web SaaS project.

```sh
npm ci
cp .env.example .env
# Replace SESSION_SECRET with at least 32 random characters.
```

Option A — self-contained demonstration:

```sh
npm run demo
# http://localhost:3000
```

The launcher downloads MongoDB 7.0.24 once, starts a real single-node replica set, applies indexes/migrations and starts both applications. The database is ephemeral for this quick-start mode. Production uses persistent Atlas storage. If you already have a MongoDB executable, set `MONGOMS_SYSTEM_BINARY` to its absolute path. The first download may take several minutes. On PowerShell, copy the example with `Copy-Item .env.example .env`.

Option B — persistent local database:

```sh
docker compose up mongo -d
# Set MONGODB_URI in .env to:
# mongodb://127.0.0.1:27017/workspaceos?replicaSet=rs0&directConnection=true
npm run db:migrate
npm run db:seed
npm run dev
```

Or run the complete environment with `docker compose up --build`. Compose deliberately allows local HTTP cookies; production sets `NODE_ENV=production` and requires HTTPS. The MongoDB Docker volume persists database state. Docker commands are supplied but have not been executed on the development machine.

## Demo accounts and walkthrough

Click **Try Live Demo** for an isolated private sandbox, valid for 24 hours, containing Apex Technologies, Vertex Consulting and Nova Digital Solutions. No registration is required. Every visitor receives separate database records. Login credentials also create a new private sandbox:

| Role    | Email                    | Password           |
| ------- | ------------------------ | ------------------ |
| Owner   | owner@workspaceos.demo   | WorkspaceDemo2026! |
| Manager | manager@workspaceos.demo | WorkspaceDemo2026! |
| Staff   | staff@workspaceos.demo   | WorkspaceDemo2026! |
| Viewer  | viewer@workspaceos.demo  | WorkspaceDemo2026! |

1. Start the Apex owner demo and create a project with a customer, budget and due date.
2. Open the project to add/complete tasks. Open Security lab and copy its project ID.
3. Switch to Vertex with the organization menu. Apex records disappear because API queries now use verified Vertex membership.
4. In Security lab, select Apex as the original organization, paste the ID and test. Both the real detail API and the probe return HTTP 404.
5. Change the demo role to Staff. Project creation, billing and membership administration are unavailable; direct API mutations return 403.
6. Return to Owner and Apex. In Subscription, choose Professional and confirm the simulation. Member limits become 25 and active project limits become 100.
7. Invite a fictional colleague in Team members. In Simulated inbox, accept the invitation. Starter’s five-member ceiling rejects acceptance until you upgrade or remove a non-owner member.
8. Upload a private document (PDF/PNG/JPEG/text, maximum 2 MB), download it and verify it cannot be fetched from Vertex.
9. Use Settings → Reset demo data to remove only your sandbox. Start another demo to restore fresh fictional data.

The demo role selector can restore Owner because each visitor owns their own sandbox. This capability is server restricted to demo owners. Switching organizations clears the simulated role override and uses that workspace’s real membership role.

## Implemented modules

- Data-driven overview, monthly paid revenue chart and task status chart.
- Customer, project, task and invoice create/read/update/delete, with search, sorting, status filters and pagination.
- Project details with linked tasks; integer-cent budgets/invoices and simulated invoice states.
- Private document upload/download/deletion with MIME/signature checks.
- Multiple organizations, profiles, account names, role management and member removal.
- Invitations with simulated inbox, acceptance and revocation; no email service.
- Subscription plans, transactional usage counters and plan changes, including downgrade validation.
- Tenant-scoped reports, JSON exports, command search, notifications and audit pagination.
- Live security probe, private sandbox reset, light/dark themes and responsive navigation.
- Separately protected platform aggregate dashboard, database health, process error monitoring and provisioning history.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run demo -- --production
# In another terminal:
npm run test:e2e
```

Vitest/Supertest tests run against an actual MongoDB replica set, not a mock repository. See [security test results](docs/SECURITY_TEST_RESULTS.md) and [development progress](DEVELOPMENT_PROGRESS.md) for the actual recorded verification outcome. The E2E tests expect an application on localhost:3000 and create their own private sandboxes. Production builds use the lockfile; `npm ci` reproduces the resolved versions.

## Configuration

| Variable                           | Purpose                                                                                      |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| MONGODB_URI                        | API-only Atlas replica-set connection string; never public                                   |
| SESSION_SECRET                     | API-only HMAC secret, at least 32 random characters                                          |
| WEB_ORIGIN                         | Exact web origin, without trailing slash; Origin/CORS validation                             |
| API_ORIGIN                         | Next.js server-only backend URL; rewrites keep browser requests same origin                  |
| PORT                               | API listen port, defaults to 4000                                                            |
| NODE_ENV                           | production enables Secure cookies and disables automatic index creation                      |
| DEMO_PASSWORD                      | Public fictional account password; use the documented default for the public walkthrough     |
| PLATFORM_EMAIL / PLATFORM_PASSWORD | Optional private platform administrator, provisioned by migration; password minimum 16 chars |
| TRUST_PROXY                        | Trusted reverse-proxy hop count, defaults to one; verify for your actual network path        |

No platform credentials are shipped. Keep them in the hosting secret store, never source control. Server session tokens are opaque, hashed in MongoDB and sent only in HttpOnly, SameSite=Lax cookies. Session lifetime is eight hours. See [architecture](docs/ARCHITECTURE.md), [permissions](docs/PERMISSIONS.md) and [operations/deployment](docs/OPERATIONS.md).

The API resolves the root `.env` file even when run through an npm workspace. For a custom local backend URL, set API_ORIGIN in `apps/web/.env.local` or export it before the Next.js build; Next.js reads configuration from its own app directory. `npm run validate:deployment` validates Render against its official schema and parses the deployment configuration.

## Deliberate boundaries

This portfolio demo does not send emails, process payments, connect external business systems, or support real customer onboarding/password recovery. Invoice payment states, plan changes and invitation delivery are explicitly simulated. Uploaded content is privately stored as bounded MongoDB binary objects; no public storage URL exists. It is not an antivirus scanning service. There is no background job queue or Redis cache because these workflows execute synchronously and do not require them. HTTP responses are `no-store, private`; TanStack Query is keyed/cleared on tenant changes. Rate limiting and error summaries are per API process; use a shared limiter/telemetry backend before horizontally scaling the API. No real credentials or business data should be placed in public demo workspaces.

Enterprise limits are configurable in the server-owned Plan collection by a database operator, not public demo clients. Expired sandboxes must be removed with the provided cleanup command on an approved daily schedule; a paid recurring hosting job has not been provisioned. The verified Render/Atlas deployment, CI run and live tests are recorded in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Database credentials remain in hosting secrets.
