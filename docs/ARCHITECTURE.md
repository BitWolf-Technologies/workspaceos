# Architecture

The mandatory BIT-WOLF stack supersedes the SQL/Prisma/RLS references in the specific brief. MongoDB does not provide PostgreSQL row-level security or relational foreign-key constraints. Protection is provided by scoped service queries, transactionally validated references, indexes and adversarial API tests. Database credentials remain exclusively on the API server.

```mermaid
flowchart LR
  Visitor[Browser: Next.js / React] -->|same-origin /api| Web[Vercel Next.js rewrite]
  Web -->|HTTPS| API[Render Express API]
  API --> Auth[Opaque session + CSRF]
  Auth --> Context[Verified membership + role]
  Context --> Service[Tenant-scoped services]
  Service --> Mongo[(Atlas MongoDB replica set)]
  Service --> Audit[Transactional audit log]
  Mongo --> Objects[Private binary document objects]
```

## Data graph

```mermaid
erDiagram
  Sandbox ||--o{ User : isolates
  Sandbox ||--o{ Organization : contains
  User ||--o{ Membership : joins
  Organization ||--o{ Membership : authorizes
  Role ||--o{ Membership : assigns
  Role }o--o{ Permission : defines
  Organization ||--|| Subscription : owns
  Plan ||--o{ Subscription : configures
  Organization ||--o{ UsageRecord : counts
  Organization ||--o{ Customer : scopes
  Customer ||--o{ Project : commissions
  Project ||--o{ Task : contains
  Project ||--o{ Document : links
  Customer ||--o{ Invoice : receives
  Organization ||--o{ Invitation : invites
  Organization ||--o{ Notification : receives
  Organization ||--o{ AuditLog : records
  User ||--o{ Session : authenticates
```

## Isolation rules

1. A random 256-bit cookie identifies a hashed server session. Absolute expiry is checked on every request in addition to TTL cleanup.
2. Active `organizationId` is stored in that session; a switch requires an existing membership in the same sandbox.
3. Middleware retrieves membership again on every request. Removing a member revokes access on the next request.
4. Every business query includes `{sandboxId, organizationId}`. Detail, update, delete, nested foreign references, download, search, export, analytics, notification and audit paths use that context.
5. Zod strict mutation schemas reject tenant identifiers and unknown keys supplied by clients. Tenant-owned schemas require both references.
6. MongoDB transactions validate foreign references and perform mutations/audit updates together. A project cannot reference a customer from another tenant; tasks and documents cannot reference a foreign project, and task assignees must be members.
7. No shared response cache: authenticated API responses use `Cache-Control: no-store, private`. Client cache is cleared and the page reloads after tenant/role changes.
8. Documents are returned through an authenticated route with `Content-Disposition: attachment`, `nosniff`, a restrictive content policy and the tenant context.

## Consistency

Project creation/completion/deletion adjusts the active-project counter within the same transaction. Member acceptance/removal adjusts member usage similarly. Atomic counter updates include a ceiling predicate. Subscription writes increment a version field to serialize usage checks against plan changes. Organization creation locks the sandbox document while checking the six-workspace demo cap. Mongoose transaction retries handle MongoDB transient write conflicts. Duplicate invitation acceptance cannot commit twice. Audit writes share the transaction for business mutations.

Unique indexes protect `(sandboxId,email)`, `(sandboxId,organizationId,userId)`, `(organizationId,invoice number)`, `(organizationId,usage key)` and a single subscription per organization. Tenant/date compound indexes support lists. Monetary values are validated safe integers in USD cents. Dashboard includes an actual aggregation pipeline for monthly revenue; the client renders paid invoices returned from the tenant query, allowing date filtering. Other derived stats are computed from database query results, never fixed dashboard values.

The public demo is a bounded demonstration, not a generic SaaS identity provider. Only configured platform credentials and preconfigured fictional demo identities can sign in. Invitation acceptance creates fictional accounts within that sandbox. The platform route exposes aggregate metadata only and requires an independently provisioned platform administrator.
