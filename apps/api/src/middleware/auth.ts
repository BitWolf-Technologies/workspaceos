import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";
import { Membership, Session, User, Sandbox } from "../models/index.js";
import { hashToken, csrfFor } from "../utils/security.js";
import { assert, AppError } from "../utils/errors.js";
import { can, type RoleKey } from "../services/permissions.js";
export interface Context {
  session: any;
  user: any;
  membership: any;
  role: RoleKey;
  scope: { sandboxId: any; organizationId: any };
  requestId: string;
}
declare module "express-serve-static-core" {
  interface Request {
    ctx: Context;
    requestId: string;
  }
}
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = req.cookies?.wos_session;
    assert(typeof token === "string", 401, "Please sign in");
    const session = await Session.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    });
    assert(session, 401, "Session expired");
    const user = await User.findById(session.userId);
    assert(user, 401, "Session expired");
    if (session.sandboxId)
      assert(
        await Sandbox.exists({
          _id: session.sandboxId,
          expiresAt: { $gt: new Date() },
        }),
        401,
        "Demo expired. Start a fresh workspace.",
      );
    const membership = session.organizationId
      ? await Membership.findOne({
          userId: user._id,
          sandboxId: session.sandboxId,
          organizationId: session.organizationId,
        })
      : null;
    req.ctx = {
      session,
      user,
      membership,
      role: session.roleOverride || membership?.role,
      scope: {
        sandboxId: session.sandboxId,
        organizationId: session.organizationId,
      },
      requestId: req.requestId,
    };
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const expected = csrfFor(token);
      const actual = req.get("x-csrf-token") || "";
      assert(
        actual.length === expected.length &&
          timingSafeEqual(Buffer.from(actual), Buffer.from(expected)),
        403,
        "Invalid CSRF token",
      );
    }
    next();
  } catch (e) {
    next(e);
  }
}
export function tenant(req: Request, _res: Response, next: NextFunction) {
  if (!req.ctx.membership)
    return next(new AppError(403, "Verified organization membership required"));
  next();
}
export const authorize =
  (permission: string) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!can(req.ctx.role, permission))
      return next(
        new AppError(403, "Your current role does not allow this action"),
      );
    next();
  };
