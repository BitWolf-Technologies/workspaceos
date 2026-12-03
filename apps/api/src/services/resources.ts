import { lockTenant } from "./transactions.js";
import mongoose from "mongoose";
import { z } from "zod";
import * as M from "../models/index.js";
import { schemas, objectId } from "../validators/index.js";
import { assert } from "../utils/errors.js";
import { escapeRegex } from "../utils/security.js";
import { audit } from "./audit.js";
import type { Context } from "../middleware/auth.js";
export function modelFor(resource: string) {
  const model = M.resourceModels[resource];
  assert(model, 404, "Unknown resource");
  return model;
}
export function listQuery(query: any) {
  return z
    .object({
      q: z.string().max(100).default(""),
      status: z.string().max(30).default(""),
      page: z.coerce.number().int().min(1).max(10000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(12),
      sort: z.enum(["newest", "oldest", "name", "amount"]).default("newest"),
      projectId: objectId.optional(),
    })
    .parse(query);
}
export async function listRecords(ctx: Context, resource: string, query: any) {
  const model = modelFor(resource),
    q = listQuery(query);
  const filter: any = { ...ctx.scope };
  if (q.q)
    filter.$or = (
      resource === "tasks"
        ? ["title"]
        : resource === "invoices"
          ? ["number", "description"]
          : resource === "customers"
            ? ["name", "company", "email"]
            : ["name"]
    ).map((key) => ({ [key]: { $regex: escapeRegex(q.q), $options: "i" } }));
  if (q.status && resource !== "documents") filter.status = q.status;
  if (q.projectId) filter.projectId = q.projectId;
  const sort: any =
    q.sort === "name"
      ? {
          [resource === "tasks"
            ? "title"
            : resource === "invoices"
              ? "number"
              : "name"]: 1,
        }
      : q.sort === "amount"
        ? { amountCents: -1 }
        : { createdAt: q.sort === "oldest" ? 1 : -1 };
  sort._id = 1;
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort(sort)
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    model.countDocuments(filter),
  ]);
  return {
    items,
    total,
    page: q.page,
    pages: Math.max(1, Math.ceil(total / q.limit)),
  };
}
export async function recordById(ctx: Context, resource: string, id: string) {
  objectId.parse(id);
  const record = await modelFor(resource)
    .findOne({ ...ctx.scope, _id: id })
    .lean();
  assert(record);
  return record;
}
async function validateReferences(ctx: Context, data: any, session: any) {
  for (const [key, model] of [
    ["customerId", M.Customer],
    ["projectId", M.Project],
  ] as const) {
    if (data[key])
      assert(
        await model.exists({ ...ctx.scope, _id: data[key] }).session(session),
        404,
        "Referenced record not found in this workspace",
      );
  }
  if (data.assigneeId)
    assert(
      await M.Membership.exists({
        ...ctx.scope,
        userId: data.assigneeId,
      }).session(session),
      404,
      "Assignee is not a workspace member",
    );
}
export async function adjustUsage(
  ctx: Context,
  key: string,
  delta: number,
  session: any,
) {
  const sub = await M.Subscription.findOne(ctx.scope).session(session);
  assert(sub, 409, "Subscription missing");
  assert(sub.status === "active", 403, "Subscription is paused");
  // Touch the subscription to serialize limit checks with plan changes.
  await M.Subscription.updateOne(
    { _id: sub._id },
    { $inc: { __v: 1 } },
    { session },
  );
  const plan = await M.Plan.findOne({ key: sub.plan }).session(session);
  assert(plan, 409, "Plan missing");
  const ceiling = plan[key];
  const filter: any = { ...ctx.scope, key };
  if (delta > 0) filter.value = { $lte: ceiling - delta };
  else filter.value = { $gte: -delta };
  const usage = await M.UsageRecord.findOneAndUpdate(
    filter,
    { $inc: { value: delta } },
    { session, returnDocument: "after" },
  );
  assert(
    usage,
    409,
    `${key === "members" ? "Team member" : "Active project"} limit reached. Upgrade your plan to continue.`,
  );
}
export async function writeRecord(
  ctx: Context,
  resource: string,
  body: unknown,
  id?: string,
) {
  const model = modelFor(resource);
  if (id) objectId.parse(id);
  const schema = schemas[resource];
  let data: any = (id ? schema.partial() : schema).strict().parse(body);
  if (resource === "documents") {
    assert(!id, 405, "Replace documents by deleting and uploading again");
    const bytes = Buffer.from(data.content, "base64");
    assert(
      bytes.length > 0 && bytes.length <= 2097152,
      400,
      "Document must be between 1 byte and 2 MB",
    );
    if (data.mime === "application/pdf")
      assert(
        bytes.subarray(0, 5).toString() === "%PDF-",
        400,
        "Invalid PDF content",
      );
    if (data.mime === "image/png")
      assert(
        bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
        400,
        "Invalid PNG content",
      );
    if (data.mime === "image/jpeg")
      assert(bytes[0] === 255 && bytes[1] === 216, 400, "Invalid JPEG content");
    data = {
      ...data,
      content: bytes,
      size: bytes.length,
      uploadedBy: ctx.user._id,
    };
  }
  return mongoose.connection.transaction(async (session) => {
    await lockTenant(ctx, session);
    // Serialize reference validation with deletions to avoid dangling links.
    if (!id) {
      const ceiling =
        resource === "projects" ? 1000 : resource === "documents" ? 20 : 250;
      assert(
        (await model.countDocuments(ctx.scope).session(session)) < ceiling,
        409,
        `Demo storage limit reached (${ceiling} ${resource} per workspace)`,
      );
      if (resource === "documents") {
        const size = await M.Document.aggregate([
          { $match: ctx.scope },
          { $group: { _id: null, total: { $sum: "$size" } } },
        ]).session(session);
        assert(
          (size[0]?.total || 0) + data.size <= 10485760,
          409,
          "Demo document storage limit is 10 MB per workspace",
        );
      }
    }
    const previous = id
      ? await model.findOne({ ...ctx.scope, _id: id }).session(session)
      : null;
    if (id) assert(previous);
    const merged = { ...(previous?.toObject() || {}), ...data };
    await validateReferences(ctx, merged, session);
    if (resource === "projects") {
      const was = previous && previous.status !== "completed";
      const active = merged.status !== "completed";
      const delta = Number(active) - Number(!!was);
      if (delta) await adjustUsage(ctx, "projects", delta, session);
    }
    const result = id
      ? await model.findOneAndUpdate(
          { ...ctx.scope, _id: id },
          { $set: data },
          { returnDocument: "after", runValidators: true, session },
        )
      : (await model.create([{ ...ctx.scope, ...data }], { session }))[0];
    await audit(
      ctx,
      `${resource}.${id ? "updated" : "created"}`,
      String(result._id),
      String(result.name || result.title || result.number),
      session,
    );
    const output = result.toObject();
    delete output.content;
    return output;
  });
}
export async function deleteRecord(ctx: Context, resource: string, id: string) {
  objectId.parse(id);
  return mongoose.connection.transaction(async (session) => {
    await lockTenant(ctx, session);
    const model = modelFor(resource);
    const record = await model
      .findOne({ ...ctx.scope, _id: id })
      .session(session);
    assert(record);
    if (resource === "customers") {
      assert(
        !(await M.Project.exists({ ...ctx.scope, customerId: id }).session(
          session,
        )) &&
          !(await M.Invoice.exists({ ...ctx.scope, customerId: id }).session(
            session,
          )),
        409,
        "Customer is linked to projects or invoices",
      );
    }
    if (resource === "projects") {
      if (record.status !== "completed")
        await adjustUsage(ctx, "projects", -1, session);
      await M.Task.deleteMany({ ...ctx.scope, projectId: id }, { session });
      await M.Document.updateMany(
        { ...ctx.scope, projectId: id },
        { $unset: { projectId: 1 } },
        { session },
      );
    }
    await model.deleteOne({ ...ctx.scope, _id: id }, { session });
    await audit(
      ctx,
      `${resource}.deleted`,
      id,
      String(record.name || record.title || record.number),
      session,
    );
  });
}
