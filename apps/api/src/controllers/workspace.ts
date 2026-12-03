import { lockTenant } from "../services/transactions.js";
import type { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import * as M from "../models/index.js";
import {
  organizationSchema,
  invitationSchema,
  objectId,
} from "../validators/index.js";
import { audit, notify } from "../services/audit.js";
import { adjustUsage, recordById, modelFor } from "../services/resources.js";
import { createOrganization } from "../services/seed.js";
import { assert } from "../utils/errors.js";
import { escapeRegex, randomToken } from "../utils/security.js";
export async function organizations(req: Request, res: Response) {
  const input = organizationSchema.strict().parse(req.body);
  const org = await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    assert(
      (await M.Organization.countDocuments({
        sandboxId: req.ctx.scope.sandboxId,
      }).session(session)) < 6,
      409,
      "Demo supports up to six workspaces",
    );
    // Serialize sandbox-level provisioning.
    await M.Sandbox.updateOne(
      { _id: req.ctx.scope.sandboxId },
      { $inc: { __v: 1 } },
      { session },
    );
    const created = await createOrganization(
      req.ctx.scope,
      req.ctx.user,
      input,
      session,
    );
    await audit(
      { ...req.ctx, scope: { ...req.ctx.scope, organizationId: created._id } },
      "organization.provisioned",
      String(created._id),
      created.name,
      session,
    );
    return created;
  });
  res.status(201).json(org);
}
export async function profile(req: Request, res: Response) {
  const input = organizationSchema.strict().parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    await M.Organization.updateOne(
      { _id: req.ctx.scope.organizationId, sandboxId: req.ctx.scope.sandboxId },
      { $set: input },
      { session, runValidators: true },
    );
    await audit(req.ctx, "organization.updated", "", input.name, session);
  });
  res.json({ ok: true });
}
export async function members(req: Request, res: Response) {
  const memberships = await M.Membership.find(req.ctx.scope).lean();
  const people = await M.User.find({
    sandboxId: req.ctx.scope.sandboxId,
    _id: { $in: memberships.map((m: any) => m.userId) },
  })
    .select("name email")
    .lean();
  res.json(
    memberships.map((m: any) => ({
      ...m,
      user: people.find((u: any) => String(u._id) === String(m.userId)),
    })),
  );
}
export async function updateMember(req: Request, res: Response) {
  const id = objectId.parse(req.params.id);
  const input =
    req.method === "DELETE"
      ? null
      : z
          .object({ role: z.enum(["manager", "staff", "viewer"]) })
          .strict()
          .parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    const membership = await M.Membership.findOne({
      ...req.ctx.scope,
      _id: id,
    }).session(session);
    assert(membership);
    assert(
      membership.role !== "owner",
      403,
      "Owner membership cannot be changed in the demo",
    );
    if (input) {
      const role = await M.Role.findOne({ key: input.role }).session(session);
      membership.role = input.role;
      membership.roleId = role._id;
      await membership.save({ session });
    } else {
      await membership.deleteOne({ session });
      await M.Task.updateMany(
        { ...req.ctx.scope, assigneeId: membership.userId },
        { $unset: { assigneeId: 1 } },
        { session },
      );
      await adjustUsage(req.ctx, "members", -1, session);
    }
    await audit(
      req.ctx,
      `member.${input ? "role-changed" : "removed"}`,
      id,
      input?.role || "",
      session,
    );
  });
  res.json({ ok: true });
}
export async function invite(req: Request, res: Response) {
  const input = invitationSchema.strict().parse(req.body);
  const invitation = await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    assert(
      !(await M.Invitation.exists({
        ...req.ctx.scope,
        email: input.email,
        status: "pending",
      }).session(session)),
      409,
      "An invitation is already pending",
    );
    const user = await M.User.findOne({
      sandboxId: req.ctx.scope.sandboxId,
      email: input.email,
    }).session(session);
    if (user)
      assert(
        !(await M.Membership.exists({
          ...req.ctx.scope,
          userId: user._id,
        }).session(session)),
        409,
        "This person is already a member",
      );
    await M.Subscription.updateOne(
      req.ctx.scope,
      { $inc: { __v: 1 } },
      { session },
    );
    const [record] = await M.Invitation.create(
      [
        {
          ...req.ctx.scope,
          ...input,
          invitedBy: req.ctx.user._id,
          expiresAt: new Date(Date.now() + 7 * 86400000),
        },
      ],
      { session },
    );
    await audit(
      req.ctx,
      "invitation.created",
      String(record._id),
      input.email,
      session,
    );
    await notify(
      req.ctx.scope,
      "Simulated invitation delivered",
      `Invitation for ${input.email} is available in the demo inbox.`,
      session,
    );
    return record;
  });
  res.status(201).json(invitation);
}
export async function acceptInvite(req: Request, res: Response) {
  const id = objectId.parse(req.params.id);
  assert(
    req.ctx.user.isDemo,
    403,
    "Simulated acceptance is restricted to demo workspaces",
  );
  await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    const invitation = await M.Invitation.findOne({
      ...req.ctx.scope,
      _id: id,
      status: "pending",
      expiresAt: { $gt: new Date() },
    }).session(session);
    assert(invitation, 404, "Invitation unavailable or expired");
    await adjustUsage(req.ctx, "members", 1, session);
    let user = await M.User.findOne({
      sandboxId: req.ctx.scope.sandboxId,
      email: invitation.email,
    }).session(session);
    if (!user)
      [user] = await M.User.create(
        [
          {
            sandboxId: req.ctx.scope.sandboxId,
            name: invitation.name,
            email: invitation.email,
            passwordHash: randomToken(),
            isDemo: true,
          },
        ],
        { session },
      );
    assert(
      !(await M.Membership.exists({
        ...req.ctx.scope,
        userId: user._id,
      }).session(session)),
      409,
      "Already a member",
    );
    const role = await M.Role.findOne({ key: invitation.role }).session(
      session,
    );
    await M.Membership.create(
      [
        {
          ...req.ctx.scope,
          userId: user._id,
          role: invitation.role,
          roleId: role._id,
        },
      ],
      { session },
    );
    invitation.status = "accepted";
    await invitation.save({ session });
    await audit(req.ctx, "invitation.accepted", id, invitation.email, session);
  });
  res.json({ ok: true });
}
export async function revokeInvite(req: Request, res: Response) {
  const id = objectId.parse(req.params.id);
  await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    assert(
      await M.Invitation.findOneAndUpdate(
        { ...req.ctx.scope, _id: id, status: "pending" },
        { $set: { status: "revoked" } },
        { session },
      ),
    );
    await audit(req.ctx, "invitation.revoked", id, "", session);
  });
  res.json({ ok: true });
}
export async function subscription(req: Request, res: Response) {
  const [subscription, plans, usage] = await Promise.all([
    M.Subscription.findOne(req.ctx.scope).lean(),
    M.Plan.find().sort({ priceCents: 1 }).lean(),
    M.UsageRecord.find(req.ctx.scope).lean(),
  ]);
  res.json({ subscription, plans, usage });
}
export async function upgrade(req: Request, res: Response) {
  const { plan } = z
    .object({ plan: z.enum(["starter", "professional", "enterprise"]) })
    .strict()
    .parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    const next = await M.Plan.findOne({ key: plan }).session(session);
    assert(next);
    const usage = await M.UsageRecord.find(req.ctx.scope).session(session);
    for (const item of usage)
      assert(
        item.value <= next[item.key],
        409,
        "Current usage exceeds this plan",
      );
    await M.Subscription.updateOne(
      req.ctx.scope,
      {
        $set: { plan, status: "active" },
        $push: { history: { plan, at: new Date(), actor: req.ctx.user.name } },
      },
      { session },
    );
    await audit(
      req.ctx,
      "subscription.changed",
      "",
      `${plan} — simulated, no payment processed`,
      session,
    );
    await notify(
      req.ctx.scope,
      "Subscription updated",
      `Your ${next.name} plan is active. This is a simulated upgrade.`,
      session,
    );
  });
  res.json({ ok: true });
}
export async function search(req: Request, res: Response) {
  const q = z.string().trim().min(1).max(100).parse(req.query.q);
  const regex = { $regex: escapeRegex(q), $options: "i" };
  const result = await Promise.all(
    Object.entries(M.resourceModels).map(async ([resource, model]) => ({
      resource,
      items: await model
        .find({
          ...req.ctx.scope,
          $or: (resource === "tasks"
            ? ["title"]
            : resource === "invoices"
              ? ["number", "description"]
              : resource === "customers"
                ? ["name", "company", "email"]
                : ["name"]
          ).map((key) => ({ [key]: regex })),
        })
        .limit(5)
        .lean(),
    })),
  );
  res.json(result);
}
export async function probe(req: Request, res: Response) {
  const { organizationId, recordId } = z
    .object({ organizationId: objectId, recordId: objectId })
    .strict()
    .parse(req.body);
  // This is the same scope used by GET /projects/:id; the supplied tenant is NEVER used as authority.
  const authorized = await M.Project.findOne({
    ...req.ctx.scope,
    _id: recordId,
  }).lean();
  const rejected = !authorized;
  await audit(
    req.ctx,
    "security.probe",
    recordId,
    `Requested organization ${organizationId}; ${rejected ? "rejected" : "authorized"} under active tenant context`,
  );
  res.status(rejected ? 404 : 200).json({
    rejected,
    status: rejected ? 404 : 200,
    activeOrganization: String(req.ctx.scope.organizationId),
    requestedOrganization: organizationId,
    message: rejected
      ? "Record not found in the active workspace. Tenant isolation enforced."
      : "This record belongs to your active workspace.",
  });
}
export async function exportRecords(req: Request, res: Response) {
  const resource = String(req.params.resource);
  assert(
    ["projects", "customers", "tasks", "invoices"].includes(resource),
    404,
  );
  const items = await modelFor(resource)
    .find(req.ctx.scope)
    .sort({ _id: 1 })
    .lean();
  const records = { items, total: items.length };
  await audit(
    req.ctx,
    "export.created",
    resource,
    `${records.items.length} records`,
  );
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="workspaceos-${resource}.json"`,
  );
  res.json({
    exportedAt: new Date(),
    organizationId: req.ctx.scope.organizationId,
    ...records,
  });
}
export async function download(req: Request, res: Response) {
  const id = objectId.parse(req.params.id);
  const record = await M.Document.findOne({ ...req.ctx.scope, _id: id }).select(
    "+content",
  );
  assert(record);
  res.setHeader("Content-Type", record.mime);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename*=UTF-8''${encodeURIComponent(record.name)}`,
  );
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  res.send(record.content);
}
export async function reset(req: Request, res: Response) {
  assert(req.ctx.user.isDemo, 403, "Only demo workspaces can be reset");
  const { confirm } = z
    .object({ confirm: z.literal("RESET") })
    .strict()
    .parse(req.body);
  assert(confirm);
  await mongoose.connection.transaction(async (session) => {
    await lockTenant(req.ctx, session);
    for (const model of M.allModels) {
      if (model.schema.path("sandboxId") && model !== M.Sandbox)
        await model.deleteMany(
          { sandboxId: req.ctx.scope.sandboxId },
          { session },
        );
    }
    await M.Sandbox.deleteOne({ _id: req.ctx.scope.sandboxId }, { session });
  });
  res.clearCookie("wos_session", { path: "/api" });
  res.json({ ok: true });
}
export async function detail(req: Request, res: Response) {
  res.json(
    await recordById(
      req.ctx,
      String(req.params.resource),
      String(req.params.id),
    ),
  );
}
