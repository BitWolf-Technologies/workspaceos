import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { env } from "../config/env.js";
import * as M from "../models/index.js";
import { provisionDemo } from "../services/seed.js";
import { randomToken, hashToken, csrfFor } from "../utils/security.js";
import { assert } from "../utils/errors.js";
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/api",
  maxAge: 8 * 60 * 60 * 1000,
};
export async function establishSession(res: Response, data: any) {
  const token = randomToken();
  await M.Session.create({
    tokenHash: hashToken(token),
    userId: data.user._id,
    sandboxId: data.sandboxId,
    organizationId: data.organizationId,
    roleOverride: data.role,
    expiresAt: new Date(Date.now() + cookieOptions.maxAge),
  });
  res.cookie("wos_session", token, cookieOptions);
  return csrfFor(token);
}
export async function startDemo(req: Request, res: Response) {
  const { role } = z
    .object({
      role: z.enum(["owner", "manager", "staff", "viewer"]).default("owner"),
    })
    .strict()
    .parse(req.body);
  const demo = await provisionDemo(role);
  const csrfToken = await establishSession(res, demo);
  res.status(201).json({ csrfToken });
}
export async function login(req: Request, res: Response) {
  const input = z
    .object({ email: z.email().max(200), password: z.string().min(1).max(200) })
    .strict()
    .parse(req.body);
  const demoRoles: Record<string, string> = {
    "owner@workspaceos.demo": "owner",
    "manager@workspaceos.demo": "manager",
    "staff@workspaceos.demo": "staff",
    "viewer@workspaceos.demo": "viewer",
  };
  if (demoRoles[input.email.toLowerCase()]) {
    assert(
      await bcrypt.compare(
        input.password,
        await bcrypt.hash(env.DEMO_PASSWORD, 10),
      ),
      401,
      "Invalid credentials",
    );
    const data = await provisionDemo(demoRoles[input.email.toLowerCase()]);
    return res.json({ csrfToken: await establishSession(res, data) });
  }
  const user = await M.User.findOne({
    email: input.email.toLowerCase(),
    platformAdmin: true,
    sandboxId: null,
  }).select("+passwordHash");
  assert(
    user && (await bcrypt.compare(input.password, user.passwordHash)),
    401,
    "Invalid credentials",
  );
  res.json({ csrfToken: await establishSession(res, { user }) });
}
export async function me(req: Request, res: Response) {
  const { user, session, role } = req.ctx;
  const memberships = await M.Membership.find({
    userId: user._id,
    sandboxId: session.sandboxId,
  }).lean();
  const organizations = await M.Organization.find({
    _id: { $in: memberships.map((m: any) => m.organizationId) },
    sandboxId: session.sandboxId,
  }).lean();
  res.json({
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      isDemo: user.isDemo,
      platformAdmin: user.platformAdmin,
    },
    role,
    memberships,
    organizations,
    organizationId: session.organizationId,
    csrfToken: csrfFor(req.cookies.wos_session),
  });
}
export async function switchOrganization(req: Request, res: Response) {
  const { organizationId } = z
    .object({ organizationId: z.string().regex(/^[a-f\d]{24}$/i) })
    .strict()
    .parse(req.body);
  assert(
    await M.Membership.exists({
      sandboxId: req.ctx.session.sandboxId,
      userId: req.ctx.user._id,
      organizationId,
    }),
    403,
    "You are not a member of this workspace",
  );
  await M.Session.updateOne(
    { _id: req.ctx.session._id },
    { $set: { organizationId }, $unset: { roleOverride: 1 } },
  );
  res.json({ ok: true });
}
export async function switchRole(req: Request, res: Response) {
  assert(
    req.ctx.user.isDemo && req.ctx.membership?.role === "owner",
    403,
    "Role simulation is available only to demo owners",
  );
  const { role } = z
    .object({ role: z.enum(["owner", "manager", "staff", "viewer"]) })
    .strict()
    .parse(req.body);
  await M.Session.updateOne(
    { _id: req.ctx.session._id },
    { $set: { roleOverride: role } },
  );
  res.json({ ok: true });
}
export async function logout(req: Request, res: Response) {
  await M.Session.deleteOne({ _id: req.ctx.session._id });
  res.clearCookie("wos_session", { ...cookieOptions, maxAge: undefined });
  res.json({ ok: true });
}
