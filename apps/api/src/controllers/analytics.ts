import type { Request, Response } from "express";
import mongoose from "mongoose";
import * as M from "../models/index.js";
import { assert } from "../utils/errors.js";
export async function dashboard(req: Request, res: Response) {
  const scope = req.ctx.scope;
  const [projects, customers, tasks, members, invoices, activity, revenue] =
    await Promise.all([
      M.Project.find(scope).sort({ updatedAt: -1 }).lean(),
      M.Customer.find(scope).lean(),
      M.Task.find(scope).sort({ dueDate: 1 }).lean(),
      M.Membership.find(scope).lean(),
      M.Invoice.find(scope).lean(),
      M.AuditLog.find(scope).sort({ createdAt: -1 }).limit(7).lean(),
      M.Invoice.aggregate([
        { $match: { ...scope, status: "paid" } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            amountCents: { $sum: "$amountCents" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);
  const people = await M.User.find({
    _id: { $in: members.map((m: any) => m.userId) },
    sandboxId: scope.sandboxId,
  })
    .select("name email")
    .lean();
  res.json({
    stats: {
      activeProjects: projects.filter((p: any) => p.status !== "completed")
        .length,
      customers: customers.length,
      openTasks: tasks.filter((t: any) => t.status !== "done").length,
      revenueCents: invoices
        .filter((i: any) => i.status === "paid")
        .reduce((a: number, i: any) => a + i.amountCents, 0),
      outstandingCents: invoices
        .filter((i: any) => ["sent", "overdue"].includes(i.status))
        .reduce((a: number, i: any) => a + i.amountCents, 0),
    },
    projects,
    tasks,
    customers,
    people,
    members,
    invoices,
    activity,
    revenue,
    taskBreakdown: ["todo", "in-progress", "done"].map((status) => ({
      name: status,
      value: tasks.filter((t: any) => t.status === status).length,
    })),
  });
}
export async function platform(req: Request, res: Response) {
  assert(
    req.ctx.user.platformAdmin,
    403,
    "Platform administrator access required",
  );
  const [
    organizations,
    users,
    activeTenants,
    subscriptions,
    usage,
    provisioning,
  ] = await Promise.all([
    M.Organization.countDocuments(),
    M.User.countDocuments(),
    M.Subscription.countDocuments({ status: "active" }),
    M.Subscription.aggregate([
      { $group: { _id: "$plan", count: { $sum: 1 } } },
    ]),
    M.UsageRecord.aggregate([
      { $group: { _id: "$key", value: { $sum: "$value" } } },
    ]),
    M.AuditLog.find({ action: "organization.provisioned" })
      .select("createdAt action")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);
  res.json({
    organizations,
    users,
    activeTenants,
    subscriptions,
    usage,
    provisioning,
    health: {
      database:
        mongoose.connection.readyState === 1 ? "connected" : "unavailable",
      uptimeSeconds: Math.floor(process.uptime()),
      errors: req.app.locals.errorCount || 0,
      lastErrors: req.app.locals.lastErrors || [],
    },
  });
}
