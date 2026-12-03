import { AuditLog, Notification } from "../models/index.js";
import type { Context } from "../middleware/auth.js";
export async function audit(
  ctx: Context,
  action: string,
  resource = "",
  details = "",
  session?: any,
) {
  await AuditLog.create(
    [
      {
        ...ctx.scope,
        actor: ctx.user.name,
        action,
        resource,
        details,
        requestId: ctx.requestId,
      },
    ],
    { session },
  );
}
export async function notify(
  scope: any,
  title: string,
  body: string,
  session?: any,
) {
  await Notification.create([{ ...scope, title, body }], { session });
}
