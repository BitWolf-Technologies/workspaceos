import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as auth from "../controllers/auth.js";
import * as workspace from "../controllers/workspace.js";
import * as analytics from "../controllers/analytics.js";
import { authenticate, tenant, authorize } from "../middleware/auth.js";
import * as M from "../models/index.js";
import {
  listRecords,
  recordById,
  writeRecord,
  deleteRecord,
} from "../services/resources.js";
import { objectId } from "../validators/index.js";
import { assert } from "../utils/errors.js";
import { audit } from "../services/audit.js";
export const router = Router();
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
router.post("/auth/demo", authLimit, auth.startDemo);
router.post("/auth/login", authLimit, auth.login);
router.use(authenticate);
router.get("/auth/me", auth.me);
router.post("/auth/logout", auth.logout);
router.post("/auth/switch", auth.switchOrganization);
router.post("/auth/role", auth.switchRole);
router.get("/platform", analytics.platform);
router.use(tenant);
router.get("/organizations", auth.me);
router.post(
  "/organizations",
  authorize("settings.write"),
  workspace.organizations,
);
router.patch("/organization", authorize("settings.write"), workspace.profile);
router.get("/dashboard", analytics.dashboard);
router.get("/reports", analytics.dashboard);
router.get("/search", workspace.search);
router.get("/members", workspace.members);
router.patch("/members/:id", authorize("team.manage"), workspace.updateMember);
router.delete("/members/:id", authorize("team.manage"), workspace.updateMember);
router.get("/invitations", authorize("team.invite"), async (req, res) =>
  res.json(
    await M.Invitation.find(req.ctx.scope).sort({ createdAt: -1 }).lean(),
  ),
);
router.post("/invitations", authorize("team.invite"), workspace.invite);
router.post(
  "/invitations/:id/accept",
  authorize("team.invite"),
  workspace.acceptInvite,
);
router.delete(
  "/invitations/:id",
  authorize("team.invite"),
  workspace.revokeInvite,
);
router.get("/subscription", workspace.subscription);
router.post(
  "/subscription/upgrade",
  authorize("billing.write"),
  workspace.upgrade,
);
router.get("/notifications", async (req, res) =>
  res.json(
    await M.Notification.find(req.ctx.scope)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ),
);
router.patch("/notifications/:id", async (req, res) => {
  const id = objectId.parse(req.params.id);
  assert(
    await M.Notification.findOneAndUpdate(
      { ...req.ctx.scope, _id: id },
      { $set: { read: true } },
    ),
  );
  res.json({ ok: true });
});
router.get("/audit", async (req, res) => {
  const page = Math.max(1, Math.min(1000, Number(req.query.page) || 1));
  const [items, total] = await Promise.all([
    M.AuditLog.find(req.ctx.scope)
      .sort({ createdAt: -1 })
      .skip((page - 1) * 20)
      .limit(20)
      .lean(),
    M.AuditLog.countDocuments(req.ctx.scope),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / 20)) });
});
router.get("/usage", async (req, res) =>
  res.json(await M.UsageRecord.find(req.ctx.scope).lean()),
);
router.post("/security/probe", workspace.probe);
router.get("/export/:resource", authorize("export"), workspace.exportRecords);
router.post("/demo/reset", authorize("settings.write"), workspace.reset);
router.get("/documents/:id/content", workspace.download);
for (const resource of Object.keys(M.resourceModels)) {
  const permission =
    resource === "tasks"
      ? "task.write"
      : resource === "documents"
        ? "document.write"
        : "business.write";
  router.get(`/${resource}`, async (req, res) =>
    res.json(await listRecords(req.ctx, resource, req.query)),
  );
  router.get(`/${resource}/:id`, async (req, res) =>
    res.json(await recordById(req.ctx, resource, String(req.params.id))),
  );
  router.post(`/${resource}`, authorize(permission), async (req, res) =>
    res.status(201).json(await writeRecord(req.ctx, resource, req.body)),
  );
  router.patch(`/${resource}/:id`, authorize(permission), async (req, res) =>
    res.json(
      await writeRecord(req.ctx, resource, req.body, String(req.params.id)),
    ),
  );
  router.delete(`/${resource}/:id`, authorize(permission), async (req, res) => {
    await deleteRecord(req.ctx, resource, String(req.params.id));
    res.json({ ok: true });
  });
}
router.post("/account", async (req, res) => {
  const { z } = await import("zod");
  const input = z
    .object({ name: z.string().trim().min(2).max(80) })
    .strict()
    .parse(req.body);
  await M.User.updateOne(
    { _id: req.ctx.user._id, sandboxId: req.ctx.scope.sandboxId },
    { $set: input },
  );
  await audit(req.ctx, "account.updated");
  res.json({ ok: true });
});
