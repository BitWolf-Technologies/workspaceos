export type RoleKey = "owner" | "manager" | "staff" | "viewer";
export const permissions: Record<RoleKey, string[]> = {
  owner: [
    "read",
    "business.write",
    "task.write",
    "document.write",
    "team.invite",
    "team.manage",
    "settings.write",
    "billing.write",
    "export",
  ],
  manager: [
    "read",
    "business.write",
    "task.write",
    "document.write",
    "team.invite",
    "export",
  ],
  staff: ["read", "task.write", "document.write"],
  viewer: ["read"],
};
export const can = (role: RoleKey, permission: string) =>
  permissions[role]?.includes(permission) ?? false;
