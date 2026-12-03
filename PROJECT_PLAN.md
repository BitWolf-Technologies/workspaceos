# WorkspaceOS implementation roadmap

## Architecture

Next.js App Router (React/TypeScript, Tailwind, shadcn-style Radix primitives, TanStack Query, React Hook Form/Zod, Recharts, Lucide) consumes a separate Express/TypeScript REST API. MongoDB/Mongoose is authoritative. Secure opaque server sessions use HttpOnly cookies and CSRF tokens; Vercel rewrites `/api` to Render to retain same-origin cookies. No mobile app is needed.

Shared collections use `sandboxId` and `organizationId`. Context is derived from the authenticated session and verified membership on every request. All visitors receive isolated fictional sandboxes; no browser database connection. MongoDB replica-set transactions protect provisioning, invitations, usage limits and reset. Private documents are stored in MongoDB binary objects behind authorized download routes (bounded demo uploads). No PostgreSQL/Prisma/RLS: mandatory stack takes precedence.

## Collections and relationships

User → Membership → Organization; Membership references Role, Role references Permission. Organization → Subscription → Plan. Tenant-owned Customer → Project → Task; Document optionally references Project; Invoice references Customer. Invitation, Notification, UsageRecord and AuditLog are tenant scoped. Session stores verified user, sandbox and active organization. Compound unique indexes protect sandbox email, membership, invoice numbering and usage counters. Cross-tenant references are validated inside transactions. Money uses integer cents.

## Folder structure

`apps/api/src/{config,models,middleware,validators,services,controllers,routes,utils,scripts}`; `apps/api/test`; `apps/web/src/{app,components,lib}`; `tests`; `scripts`; `docs`; `.github/workflows`.

## Permissions

Owner: all organization operations. Manager: business records, invites, reports (cannot assign owner or edit owner membership). Staff: read business records, create/update tasks, upload documents. Viewer: read only. Billing/settings/membership removal: owner. Platform admin: separate credential-based login; aggregate system metadata only, no ordinary demo access. Demo role changes apply only to the visitor's own membership.

## Navigation

Overview, Customers, Projects (details/tasks), Tasks, Team (members/invitations/inbox), Documents, Invoices, Reports, Activity, Security lab, Subscription, Settings; global organization switcher, command search, notifications, theme toggle and account menu. Separate platform overview.

## API

`GET /health`; `POST /auth/demo|login|logout`; `GET /auth/me`; `POST /auth/switch|role`; `GET/POST /organizations`; `PATCH /organization`; `GET /dashboard|search|reports|audit|usage`; CRUD `/customers|projects|tasks|documents|invoices`; authenticated `/documents/:id/content`; `/members`, `/invitations`, `/invitations/:id/accept`; `/notifications`; `/subscription`, `/subscription/upgrade`; `/export/:resource`; `/security/probe`; `POST /demo/reset`; restricted `/platform`. All mutations validate Zod input, CSRF, permissions and tenant references.

## Milestones

1. [x] Workspace, configuration and architecture documentation.
2. [x] Schemas, indexes, migrations, seeds and transactions.
3. [x] Sessions, tenant context, RBAC, validation and API modules.
4. [x] Premium responsive web application connected to APIs.
5. [x] Demo workflow, role/tenant isolation and subscriptions.
6. [x] Unit/integration/E2E tests and local production verification.
7. [x] Documentation, Docker, CI and deployment preparation.

Cloud provisioning and public deployment were completed and live-tested on 3 December 2026 using GitHub, Render web/API services and MongoDB Atlas. Docker execution remains unverified. See docs/DEPLOYMENT.md and DEVELOPMENT_PROGRESS.md.

## Validation

Replica-set backed Supertest integration tests cover tenant IDs, nested references, files, search, exports, roles, plan limits, CSRF, session invalidation and reset. Playwright covers the complete visitor journey. Run lint, TypeScript and production builds. Record actual results and limitations in DEVELOPMENT_PROGRESS.md.
