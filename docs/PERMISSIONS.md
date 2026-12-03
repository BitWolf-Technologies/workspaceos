# Permissions matrix

| Capability                                         | Owner | Manager | Staff | Viewer | Platform admin             |
| -------------------------------------------------- | ----- | ------- | ----- | ------ | -------------------------- |
| Read active workspace records, reports, activity   | Yes   | Yes     | Yes   | Yes    | No implicit tenant access  |
| Customers/projects/invoices create, update, delete | Yes   | Yes     | No    | No     | No                         |
| Tasks and documents create, update, delete         | Yes   | Yes     | Yes   | No     | No                         |
| JSON business exports                              | Yes   | Yes     | No    | No     | No                         |
| Invite/revoke/simulate invitation acceptance       | Yes   | Yes     | No    | No     | No                         |
| Change non-owner roles / remove members            | Yes   | No      | No    | No     | No                         |
| Workspace profile / create organization / reset    | Yes   | No      | No    | No     | No                         |
| Subscription plan change                           | Yes   | No      | No    | No     | No                         |
| Personal display name / mark notifications read    | Yes   | Yes     | Yes   | Yes    | Separate platform identity |
| Platform totals and health                         | No    | No      | No    | No     | Yes                        |

The Owner membership cannot be removed or downgraded through the public demo. Manager invitations can assign manager/staff/viewer, never owner. Plan limits are enforced by the API even if the browser hides or modifies controls. Platform access does not imply any organization membership. Ordinary demo requests to `/api/platform` return 403.

Permissions are defined in `apps/api/src/services/permissions.ts`, seeded into Role/Permission collections and applied by route middleware. Demo role overrides are a controlled feature: the server checks that the identity is a demo owner, and an override can only affect its own session. The underlying membership remains the owner of that visitor’s sandbox.
