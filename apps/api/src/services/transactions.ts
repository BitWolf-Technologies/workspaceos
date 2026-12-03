import { Organization, Membership, Sandbox } from "../models/index.js";
import type { Context } from "../middleware/auth.js";
import type { ClientSession } from "mongoose";
import { assert } from "../utils/errors.js";
/** Serializes related writes and rechecks tenant existence after request authentication. */
export async function lockTenant(ctx: Context, session: ClientSession) {
  const locked = await Organization.updateOne(
    { _id: ctx.scope.organizationId, sandboxId: ctx.scope.sandboxId },
    { $inc: { __v: 1 } },
    { session },
  );
  assert(locked.matchedCount === 1, 404, "Workspace is no longer available");
  assert(
    await Sandbox.exists({
      _id: ctx.scope.sandboxId,
      expiresAt: { $gt: new Date() },
    }).session(session),
    401,
    "Demo sandbox expired",
  );
  assert(
    await Membership.exists({ ...ctx.scope, userId: ctx.user._id }).session(
      session,
    ),
    403,
    "Workspace membership is no longer available",
  );
}
