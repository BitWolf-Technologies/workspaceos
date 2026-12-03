# REST API

All paths below are prefixed `/api`. Authenticated requests use the `wos_session` HttpOnly cookie. Call `GET /auth/me` to obtain the per-session CSRF token, and send `X-CSRF-Token` on every authenticated mutation. Mutation Origin, when present, must match WEB_ORIGIN. Errors are JSON `{error,requestId}`. Missing sessions return 401; permission failures 403; unavailable/foreign records 404; invalid input 400; unique/usage conflicts 409. Rate limiting may return 429.

## Authentication and organization context

| Method | Path           | Body / result                                                                        |
| ------ | -------------- | ------------------------------------------------------------------------------------ |
| POST   | /auth/demo     | `{role?: owner\|manager\|staff\|viewer}` provisions a private sandbox                |
| POST   | /auth/login    | `{email,password}` public demo identity or configured platform admin                 |
| GET    | /auth/me       | Safe user profile, memberships, organizations, current organization/role, CSRF token |
| POST   | /auth/logout   | Revokes the session                                                                  |
| POST   | /auth/switch   | `{organizationId}` verifies membership before switching                              |
| POST   | /auth/role     | `{role}` controlled session-only demo owner role simulation                          |
| GET    | /organizations | Same membership context as `/auth/me`                                                |
| POST   | /organizations | `{name,industry,website?,description?}` owner, up to six demo workspaces             |
| PATCH  | /organization  | `{name,industry,website?,description?}` owner updates active profile                 |
| POST   | /account       | `{name}` updates the authenticated display name                                      |

## Business resources

`GET/POST /customers|projects|tasks|documents|invoices`, `GET/PATCH/DELETE /<resource>/:id` (documents cannot be patched; replace by delete/upload). Mutations never accept sandboxId or organizationId. Lists support `q`, `status`, `page`, `limit` (1–100), `sort` (`newest`, `oldest`, `name`, `amount`) and optional `projectId`. Response: `{items,total,page,pages}`. Search regex metacharacters are escaped.

- Customer: `{name,email,company,status?:active|lead|inactive}`.
- Project: `{name,description?,customerId?,status?:planning|active|completed|on-hold,budgetCents?,progress?,dueDate?}`.
- Task: `{title,projectId,assigneeId?,status?:todo|in-progress|done,priority?:low|medium|high,dueDate?}`.
- Invoice: `{number,customerId,description,amountCents,status?:draft|sent|paid|overdue,dueDate?}`. Monetary values must be safe integer minor units. Status changes are simulated.
- Document: `{name,projectId?,mime,content}`. `content` is base64 of 1 byte–2 MB. Allowed MIME types are text/plain, application/pdf, image/png, image/jpeg, with binary signature validation. Maximum 20 documents / 10 MB per workspace. Content is excluded from ordinary API responses.
- Dates use ISO 8601 datetime strings or null.
- Demo safety caps: 250 customers/tasks/invoices, 1,000 total projects (active projects additionally limited by subscription).
- `GET /documents/:id/content` requires the active tenant context and returns attachment bytes.

## Team, billing and observability

| Method   | Path                    | Purpose                                                                 |
| -------- | ----------------------- | ----------------------------------------------------------------------- |
| GET      | /members                | Scoped memberships with safe user profiles                              |
| PATCH    | /members/:id            | Owner changes a non-owner role using `{role:manager                     | staff        | viewer}`                 |
| DELETE   | /members/:id            | Owner removes non-owner, unassigns tasks and releases member usage      |
| GET/POST | /invitations            | Manager/owner list or invite `{name,email,role}`                        |
| POST     | /invitations/:id/accept | Simulate acceptance transactionally; enforce member limits              |
| DELETE   | /invitations/:id        | Revoke pending simulated invitation                                     |
| GET      | /subscription           | Current subscription, plan definitions, usage and history               |
| POST     | /subscription/upgrade   | Owner applies `{plan:starter                                            | professional | enterprise}`; no payment |
| GET      | /usage                  | Scoped usage counters                                                   |
| GET      | /dashboard, /reports    | Query-derived business data, stats and aggregation results              |
| GET      | /search?q=...           | Search all business resources within active tenant only                 |
| GET      | /export/:resource       | Complete tenant JSON attachment for projects/customers/tasks/invoices   |
| GET      | /audit?page=1           | Scoped audit history, 20 records per page                               |
| GET      | /notifications          | Latest 50 in-app notifications                                          |
| PATCH    | /notifications/:id      | Mark scoped notification read                                           |
| POST     | /security/probe         | `{organizationId,recordId}` records safe probe using real session scope |
| POST     | /demo/reset             | Owner-only `{confirm:"RESET"}` removes just this visitor sandbox        |
| GET      | /platform               | Separate platform-admin aggregate dashboard, no business records        |
| GET      | /health                 | Public database connectivity/readiness; 200 or 503                      |

No email, payment or other external-service request is issued by any demo endpoint. Health has no credentials; platform aggregates require independent platform credentials.
