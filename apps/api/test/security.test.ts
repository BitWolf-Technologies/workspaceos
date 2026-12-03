import { beforeAll, afterAll, describe, it, expect } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { createApp } from "../src/app.js";
import * as M from "../src/models/index.js";
import { seedGlobals } from "../src/services/seed.js";
import { can } from "../src/services/permissions.js";
import { escapeRegex } from "../src/utils/security.js";
let replica: MongoMemoryReplSet;
const app = createApp();
let agent: ReturnType<typeof request.agent>;
let csrf: string;
let apex: string;
let vertex: string;
let project: any;
let customer: any;
let document: any;
let invitation: any;
const send = (path: string, body: any) =>
  agent.post(`/api${path}`).set("x-csrf-token", csrf).send(body);
const update = (path: string, body: any) =>
  agent.patch(`/api${path}`).set("x-csrf-token", csrf).send(body);
beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    binary: { version: "7.0.24" },
  });
  await mongoose.connect(replica.getUri("workspaceos-test"));
  for (const model of M.allModels) await model.createIndexes();
  await seedGlobals();
  agent = request.agent(app);
  const login = await agent.post("/api/auth/demo").send({});
  expect(login.status).toBe(201);
  const me = await agent.get("/api/auth/me");
  csrf = me.body.csrfToken;
  apex = me.body.organizations.find((o: any) => o.slug === "apex")._id;
  vertex = me.body.organizations.find((o: any) => o.slug === "vertex")._id;
  project = (await agent.get("/api/projects")).body.items[0];
  customer = (await agent.get("/api/customers")).body.items[0];
  document = (await agent.get("/api/documents")).body.items[0];
  invitation = (await agent.get("/api/invitations")).body[0];
});
afterAll(async () => {
  await mongoose.disconnect();
  if (replica) await replica.stop();
});
describe("Unit: permissions and safe search", () => {
  it("defines least privilege roles", () => {
    expect(can("owner", "billing.write")).toBe(true);
    expect(can("manager", "settings.write")).toBe(false);
    expect(can("staff", "task.write")).toBe(true);
    expect(can("staff", "business.write")).toBe(false);
    expect(can("viewer", "document.write")).toBe(false);
  });
  it("escapes regular expression syntax", () => {
    expect(new RegExp(escapeRegex("a.*[b]")).test("a.*[b]")).toBe(true);
    expect(new RegExp(escapeRegex(".*")).test("hello")).toBe(false);
  });
});
describe("Integration: secure sessions and tenant boundaries", () => {
  it("protects platform login, session logout and request origin", async () => {
    const admin = request.agent(app);
    expect(
      (
        await admin
          .post("/api/auth/login")
          .send({
            email: "platform@test.example",
            password: "incorrect-password",
          })
      ).status,
    ).toBe(401);
    expect(
      (
        await admin
          .post("/api/auth/login")
          .send({
            email: "platform@test.example",
            password: "Test-only-platform-password-2026!",
          })
      ).status,
    ).toBe(200);
    const metadata = await admin.get("/api/platform");
    expect(metadata.status).toBe(200);
    expect(metadata.body.organizations).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(metadata.body)).not.toContain("Apex Technologies");
    expect((await admin.get("/api/projects")).status).toBe(403);
    const current = await admin.get("/api/auth/me");
    expect(current.body.user.platformAdmin).toBe(true);
    expect(
      (
        await admin
          .post("/api/auth/logout")
          .set("x-csrf-token", current.body.csrfToken)
          .send({})
      ).status,
    ).toBe(200);
    expect((await admin.get("/api/platform")).status).toBe(401);
    expect(
      (
        await send("/projects", { name: "Origin check" }).set(
          "Origin",
          "https://untrusted.example",
        )
      ).status,
    ).toBe(403);
    expect((await agent.get("/api/health")).body.status).toBe("healthy");
    const roles = await M.Role.findOne({ key: "owner" }).populate(
      "permissions",
    );
    expect(roles.permissions.some((p: any) => p.key === "billing.write")).toBe(
      true,
    );
  });
  it("rejects anonymous requests and missing CSRF", async () => {
    expect((await request(app).get("/api/projects")).status).toBe(401);
    expect((await agent.post("/api/projects").send({})).status).toBe(403);
    expect(
      (
        await send("/auth/switch", {
          organizationId: new mongoose.Types.ObjectId().toString(),
        })
      ).status,
    ).toBe(403);
  });
  it("validates input and rejects frontend tenant overrides", async () => {
    expect((await send("/projects", { name: "x" })).status).toBe(400);
    expect(
      (
        await send("/projects", {
          name: "Tenant override",
          organizationId: vertex,
        })
      ).status,
    ).toBe(400);
    expect((await agent.get("/api/projects/invalid")).status).toBe(400);
    expect((await agent.get("/api/projects?q=%5B.*")).status).toBe(200);
  });
  it("creates a project and rejects all cross-tenant identifier paths", async () => {
    const created = await send("/projects", {
      name: "Confidential Apex Blueprint",
      customerId: customer._id,
      status: "active",
      budgetCents: 123456,
    });
    expect(created.status).toBe(201);
    project = created.body;
    expect(
      (await send("/auth/switch", { organizationId: vertex })).status,
    ).toBe(200);
    expect((await agent.get(`/api/projects/${project._id}`)).status).toBe(404);
    expect(
      (await update(`/projects/${project._id}`, { name: "Unauthorized edit" }))
        .status,
    ).toBe(404);
    expect(
      (
        await agent
          .delete(`/api/projects/${project._id}`)
          .set("x-csrf-token", csrf)
      ).status,
    ).toBe(404);
    expect(
      (
        await send("/projects", {
          name: "Invalid relationship",
          customerId: customer._id,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await send("/tasks", {
          title: "Foreign project task",
          projectId: project._id,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await send("/invoices", {
          number: "INV-FOREIGN",
          description: "Foreign customer",
          customerId: customer._id,
          amountCents: 100,
        })
      ).status,
    ).toBe(404);
    expect(
      (await agent.get(`/api/documents/${document._id}/content`)).status,
    ).toBe(404);
    expect(
      (await send(`/invitations/${invitation._id}/accept`, {})).status,
    ).toBe(404);
    const search = await agent.get("/api/search?q=Confidential%20Apex");
    expect(search.body.every((g: any) => g.items.length === 0)).toBe(true);
    const exported = await agent.get("/api/export/projects");
    expect(exported.headers["cache-control"]).toBe("no-store, private");
    expect(exported.body.items.some((p: any) => p._id === project._id)).toBe(
      false,
    );
    const dashboard = await agent.get("/api/dashboard");
    expect(
      dashboard.body.projects.some((p: any) => p._id === project._id),
    ).toBe(false);
    const probe = await send("/security/probe", {
      organizationId: apex,
      recordId: project._id,
    });
    expect(probe.status).toBe(404);
    expect(probe.body.rejected).toBe(true);
    expect((await send("/auth/switch", { organizationId: apex })).status).toBe(
      200,
    );
    expect((await agent.get(`/api/projects/${project._id}`)).status).toBe(200);
  });
  it("isolates visitors even when their organization names match", async () => {
    const other = request.agent(app);
    expect((await other.post("/api/auth/demo").send({})).status).toBe(201);
    expect((await other.get(`/api/projects/${project._id}`)).status).toBe(404);
    const me = await other.get("/api/auth/me");
    expect(
      (
        await other
          .post("/api/auth/switch")
          .set("x-csrf-token", me.body.csrfToken)
          .send({ organizationId: apex })
      ).status,
    ).toBe(403);
  });
  it("enforces staff and viewer roles at API level and denies platform access", async () => {
    expect((await send("/auth/role", { role: "staff" })).status).toBe(200);
    expect((await send("/projects", { name: "Denied project" })).status).toBe(
      403,
    );
    expect(
      (await send("/subscription/upgrade", { plan: "professional" })).status,
    ).toBe(403);
    expect(
      (
        await send("/invitations", {
          name: "Denied User",
          email: "denied@example.com",
          role: "viewer",
        })
      ).status,
    ).toBe(403);
    expect((await agent.get("/api/platform")).status).toBe(403);
    const task = await send("/tasks", {
      title: "Authorized staff task",
      projectId: project._id,
    });
    expect(task.status).toBe(201);
    expect(
      (await update(`/tasks/${task.body._id}`, { status: "done" })).status,
    ).toBe(200);
    expect((await send("/auth/role", { role: "viewer" })).status).toBe(200);
    expect(
      (await update(`/tasks/${task.body._id}`, { status: "todo" })).status,
    ).toBe(403);
    expect((await agent.get("/api/projects")).status).toBe(200);
    expect((await agent.get("/api/export/projects")).status).toBe(403);
    await send("/auth/role", { role: "owner" });
  });
  it("checks file signatures, private downloads and cross-tenant nested documents", async () => {
    expect(
      (
        await send("/documents", {
          name: "Invalid PDF",
          mime: "application/pdf",
          content: Buffer.from("not a pdf").toString("base64"),
        })
      ).status,
    ).toBe(400);
    const uploaded = await send("/documents", {
      name: "Client brief.txt",
      mime: "text/plain",
      content: Buffer.from("Private project brief").toString("base64"),
      projectId: project._id,
    });
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.content).toBeUndefined();
    const downloaded = await agent.get(
      `/api/documents/${uploaded.body._id}/content`,
    );
    expect(downloaded.status).toBe(200);
    expect(downloaded.text).toBe("Private project brief");
    expect(downloaded.headers["content-disposition"]).toContain("attachment");
    await send("/auth/switch", { organizationId: vertex });
    expect(
      (
        await send("/documents", {
          name: "Foreign link",
          mime: "text/plain",
          content: "SGVsbG8=",
          projectId: project._id,
        })
      ).status,
    ).toBe(404);
    await send("/auth/switch", { organizationId: apex });
  });
  it("enforces active project quotas atomically under concurrent requests", async () => {
    expect(
      (await send(`/invitations/${invitation._id}/accept`, {})).status,
    ).toBe(409);
    await M.UsageRecord.updateOne(
      { organizationId: apex, key: "projects" },
      { $set: { value: 9 } },
    );
    const responses = await Promise.all([
      send("/projects", { name: "Last available slot", status: "active" }),
      send("/projects", { name: "Contending project slot", status: "active" }),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      (await send("/subscription/upgrade", { plan: "professional" })).status,
    ).toBe(200);
    expect(
      (await send("/projects", { name: "After upgrade", status: "active" }))
        .status,
    ).toBe(201);
    expect(
      (await send("/subscription/upgrade", { plan: "starter" })).status,
    ).toBe(409);
    const actual = await M.Project.countDocuments({
      organizationId: apex,
      status: { $ne: "completed" },
    });
    await M.UsageRecord.updateOne(
      { organizationId: apex, key: "projects" },
      { $set: { value: actual } },
    );
  });
  it("simulates invitations, preserves owner role and records audit history", async () => {
    const sub = await agent.get("/api/subscription");
    expect(sub.body.subscription.plan).toBe("professional");
    expect(
      (await send(`/invitations/${invitation._id}/accept`, {})).status,
    ).toBe(200);
    expect(
      (await send(`/invitations/${invitation._id}/accept`, {})).status,
    ).toBe(404);
    const members = await agent.get("/api/members");
    expect(members.body.length).toBe(6);
    const owner = members.body.find((m: any) => m.role === "owner");
    expect(
      (await update(`/members/${owner._id}`, { role: "viewer" })).status,
    ).toBe(403);
    expect((await agent.get("/api/audit")).body.items.length).toBeGreaterThan(
      0,
    );
  });
  it("creates another workspace transactionally and switches into empty data", async () => {
    const created = await send("/organizations", {
      name: "Helix Research",
      industry: "Research",
    });
    expect(created.status).toBe(201);
    await send("/auth/switch", { organizationId: created.body._id });
    expect((await agent.get("/api/projects")).body.total).toBe(0);
    const orgCustomer = await send("/customers", {
      name: "Ella Walsh",
      email: "ella@fictional.example",
      company: "Fictional Labs",
    });
    expect(orgCustomer.status).toBe(201);
    await send("/auth/switch", { organizationId: apex });
  });
  it("maintains invoice integrity, integer money, task cascades and complete exports", async () => {
    const created = await send("/customers", {
      name: "Lena Foster",
      email: "lena@fictional.example",
      company: "Fictional Research",
    });
    expect(created.status).toBe(201);
    const input = {
      number: "INV-INTEGRITY-001",
      customerId: created.body._id,
      description: "Research milestone",
      amountCents: 12345,
    };
    expect((await send("/invoices", input)).status).toBe(201);
    expect((await send("/invoices", input)).status).toBe(409);
    expect(
      (
        await send("/invoices", {
          ...input,
          number: "INV-FRACTION",
          amountCents: 12.3,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await agent
          .delete(`/api/customers/${created.body._id}`)
          .set("x-csrf-token", csrf)
      ).status,
    ).toBe(409);
    const p = await send("/projects", { name: "Cascade verification" });
    expect(p.status).toBe(201);
    const t = await send("/tasks", {
      title: "Linked cascade task",
      projectId: p.body._id,
    });
    expect(t.status).toBe(201);
    expect(
      (
        await agent
          .delete(`/api/projects/${p.body._id}`)
          .set("x-csrf-token", csrf)
      ).status,
    ).toBe(200);
    expect((await agent.get(`/api/tasks/${t.body._id}`)).status).toBe(404);
    const filtered = await agent.get(
      "/api/customers?q=Fictional%20Research&sort=name&limit=1",
    );
    expect(filtered.body.total).toBe(1);
    expect(filtered.body.items[0]._id).toBe(created.body._id);
    const all = await agent.get("/api/export/projects");
    expect(all.body.total).toBe(
      await M.Project.countDocuments({ organizationId: apex }),
    );
  });
  it("prevents dangling references during concurrent create and delete", async () => {
    const customer = await send("/customers", {
      name: "Race Fixture",
      email: "race@fictional.example",
      company: "Concurrency Lab",
    });
    const outcomes = await Promise.all([
      send("/projects", {
        name: "Concurrent reference",
        customerId: customer.body._id,
      }),
      agent
        .delete(`/api/customers/${customer.body._id}`)
        .set("x-csrf-token", csrf),
    ]);
    expect([
      [201, 409],
      [404, 200],
    ]).toContainEqual(outcomes.map((r) => r.status));
    const project = await M.Project.findOne({
      organizationId: apex,
      name: "Concurrent reference",
    });
    if (project)
      expect(
        await M.Customer.exists({
          _id: project.customerId,
          organizationId: apex,
        }),
      ).toBeTruthy();
  });
  it("resets only the current visitor sandbox and invalidates sessions", async () => {
    const other = request.agent(app);
    await other.post("/api/auth/demo").send({});
    expect((await send("/demo/reset", { confirm: "RESET" })).status).toBe(200);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
    expect((await other.get("/api/projects")).status).toBe(200);
  });
});
