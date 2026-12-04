# Development progress

Updated 4 December 2026.

## Sidebar and browser icon update

- Made the fixed sidebar independently scrollable with mouse/touch/keyboard support, preventing flex items from shrinking away in short desktop and mobile viewports.
- Kept organization menus within the sidebar's scrolling width.
- Added a Crimson Rose layered-workspace SVG favicon through Next.js App Router's icon convention.
- Added a browser regression check covering short-view navigation reachability, independent scrolling, organization switching menu bounds and favicon loading.
- Local validation passed: ESLint, TypeScript, production web build and the focused desktop/mobile sidebar/favicon browser test.

## Verified cloud release

- Pushed the complete project to https://github.com/BitWolf-Technologies/workspaceos.
- Deployed Next.js and Express on separate Free Render services in Singapore; both reached live and the Blueprint reached in_sync.
- Provisioned a dedicated MongoDB Atlas project/Free cluster, restricted database user and Singapore-only Render egress allowlist. Secrets are stored in Render.
- Live application: https://workspaceos-web-760w.onrender.com. API health: https://workspaceos-api-760w.onrender.com/api/health.
- GitHub Actions passed the complete Node.js 24 pipeline, including 15 API/unit/integration tests and three browser tests.
- All three live desktop/mobile browser tests and ten direct live API security check groups passed. Details: docs/DEPLOYMENT.md.

## Latest design update

- Applied Crimson Rose (#BE123C), Deep Burgundy (#881337), Dusty Rose (#FDA4AF), Rose Mist (#FFF1F2) and Stone Black (#1C1917) across the application, chart series, organization marks and new demo seeds.
- Added warm rose/stone dark-mode equivalents while preserving distinct success, warning and destructive states.
- Theme verification: TypeScript, ESLint, API/web production builds and all three Chromium browser journeys passed; desktop/mobile screenshots regenerated.

## Completed features

- Monorepo with Next.js App Router/React/TypeScript/Tailwind, Radix-backed shadcn-style UI, Lucide, TanStack Query, React Hook Form/Zod and Recharts; separate modular Express/TypeScript/Mongoose API.
- MongoDB schemas for every requested entity, ObjectId references, compound/unique indexes, versioned idempotent migrations, realistic fictional seeds, transactionally consistent usage and audit logging.
- Opaque hashed server sessions, bcrypt, HttpOnly/SameSite cookies, production Secure cookies, CSRF/Origin validation, Helmet, CORS, rate limits, strict input validation and server RBAC.
- Private visitor sandboxes with Apex, Vertex and Nova, convenient role demos, verified organization switching, and a real cross-tenant security probe.
- Functional customers, projects, linked tasks, private documents and invoices; search/filter/sort/pagination, validated forms, confirmations, toasts, loading/empty/error states and complete JSON exports.
- Organization creation/profile, account display names, team membership/role/removal, simulated invitation inbox/acceptance/revocation and in-app notifications.
- Database-derived dashboard/reports, subscription selection/history, atomic plan ceilings, upgrade simulation, downgrade checks and usage meters.
- Restricted platform-admin login and aggregate organization/user/subscription/usage/provisioning/health/error metadata.
- Tenant-aware reference serialization, mutation-time membership/existence rechecks, demo storage bounds and tenant/role-scoped client query keys with cache clearing on context changes.
- Responsive light/dark interface, private document attachment downloads, locally bundled Inter fonts and keyboard-accessible dialogs/navigation.
- Safe sandbox reset, expired-sandbox cleanup command, structured logs, readiness endpoint and graceful shutdown.
- README, API reference, architecture/data diagrams, permissions matrix, security results, backup/recovery/scaling guidance, Docker/Compose, Render Blueprint, Vercel config and GitHub Actions.
- Git repository published to BIT-WOLF's GitHub account; the public application is deployed and live-tested.

## Features currently under development

- None. Final verification and documentation have been completed locally.

## Remaining external verification

- GitHub branch protection, durable external monitoring and production backup/restore drills remain operational hardening tasks.
- Vercel remains an optional alternative frontend target; this deployment uses Render for both applications as requested.
- Execute Docker builds/Compose in an environment with Docker available.
- Schedule daily sandbox cleanup on the host, configure durable external monitoring and complete a production backup/restore drill.

## Discovered and resolved issues

- Large MongoDB 8 download exceeded the test setup timeout. Final suites use the available MongoDB 7.0.24 binary; the portable launcher/test version is pinned to 7.0.24.
- Mongoose multi-record create calls required ordered execution inside transactions. Seed provisioning now uses validated ordered insertMany operations.
- Local launcher passed API PORT to Next.js. Next.js now receives an explicit 3000 port.
- Decorative organization initials polluted accessible switcher button names. They are now hidden from assistive technology.
- Wrapped form selects included option text in their accessible labels. Explicit accessible names now keep customer, project, status and role fields stable for keyboard/assistive tools.
- A component split initially moved client directives below imports; corrected and verified by production builds.
- Browser selectors were made unambiguous and role/context changes wait for real reload completion.
- Mutation/reference concurrency reviewed; organization locks and transaction-local tenant/membership checks prevent dangling references and writes after reset.
- Private export pagination was removed so exports include all bounded workspace records.
- Role-to-Permission references corrected to real ObjectIds; seeded document byte lengths reflect actual content.
- API configuration now resolves the repository root `.env` from source and compiled workspace execution.
- Charts render deterministically without transient empty animation frames; core business typography was increased for readability.

## Testing results

- Vitest/Supertest: **15 passed**, using an actual MongoDB replica set.
- Playwright Chromium: **3 passed**, desktop business/security flow, secondary module workflows (invitations, search, profile and reset), plus mobile navigation/theme/overflow checks.
- Web/API TypeScript: passed.
- ESLint: passed, zero warnings.
- Express TypeScript and Next.js production builds: passed.
- Production dependency audit: **0 known vulnerabilities** at execution time.
- Render Blueprint: validated against official JSON Schema; Compose/CI YAML and Vercel JSON parsed successfully.
- Desktop and mobile screenshots visually inspected. Details and evidence limits: `docs/SECURITY_TEST_RESULTS.md`.

## Known limitations

- Payments, invoice payment states, invitation email delivery and external notifications are explicitly simulated; no real external services are called.
- This is a fictional portfolio demo, with no public real-business registration/password recovery workflow.
- Documents use private MongoDB binary objects: 2 MB/file, 20 files and 10 MB/organization. Content signatures are checked; antivirus scanning is not provided.
- Demo business caps: 250 customers/tasks/invoices and 1,000 total projects per organization, in addition to subscription active-project limits. Maximum six workspaces per visitor sandbox.
- Quick-start launcher database is ephemeral; persistent local Docker MongoDB or Atlas is documented for durable data.
- API rate-limit/error state is process-local. Shared limiting/durable telemetry is required before horizontal API scaling.
- The 24-hour retention cleanup script must be scheduled on the hosting platform; access expires immediately even before deletion runs.
- Local runtime was Node.js 26.13.0. Remote GitHub CI and Render deployment passed on Node.js 24; Render resolved 24.23.0 at deployment time.
- Chromium desktop/mobile tested; Safari/Firefox, physical devices and Docker were not executed. No mobile app is relevant to this project.

## Deployment status

- Functional production build runs locally at http://localhost:3000 with the Express API and real MongoDB replica set.
- Public Render web/API and Atlas database are deployed and verified. Both HTTPS health endpoints return 200 with database connected. Resource URLs, current limits and live test evidence are recorded in docs/DEPLOYMENT.md.
