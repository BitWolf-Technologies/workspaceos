import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import * as M from "../models/index.js";
import { env } from "../config/env.js";
import { permissions } from "./permissions.js";
export const plans = [
  {
    key: "starter",
    name: "Starter",
    members: 5,
    projects: 10,
    priceCents: 1900,
  },
  {
    key: "professional",
    name: "Professional",
    members: 25,
    projects: 100,
    priceCents: 7900,
  },
  {
    key: "enterprise",
    name: "Enterprise",
    members: 100,
    projects: 500,
    priceCents: 24900,
  },
];
export async function seedGlobals() {
  for (const plan of plans)
    await M.Plan.updateOne(
      { key: plan.key },
      { $setOnInsert: plan },
      { upsert: true },
    );
  for (const permission of [...new Set(Object.values(permissions).flat())])
    await M.Permission.updateOne(
      { key: permission },
      { $setOnInsert: { key: permission, description: permission } },
      { upsert: true },
    );
  for (const [key, values] of Object.entries(permissions))
    await M.Role.updateOne(
      { key },
      {
        $set: {
          key,
          permissions: (await M.Permission.find({ key: { $in: values } })).map(
            (p: any) => p._id,
          ),
        },
      },
      { upsert: true },
    );
  if (env.PLATFORM_PASSWORD) {
    if (env.PLATFORM_PASSWORD.length < 16)
      throw new Error("Platform password must be at least 16 characters");
    await M.User.updateOne(
      { sandboxId: null, email: env.PLATFORM_EMAIL },
      {
        $set: {
          name: "Platform administrator",
          passwordHash: await bcrypt.hash(env.PLATFORM_PASSWORD, 12),
          platformAdmin: true,
          isDemo: false,
        },
      },
      { upsert: true },
    );
  }
}
const definitions = [
  {
    name: "Apex Technologies",
    slug: "apex",
    industry: "Technology & engineering",
    color: "#BE123C",
    customers: [
      "Meridian Health",
      "Stratos Financial",
      "Evergreen Retail",
      "Orbit Logistics",
    ],
    projects: [
      "Client portal redesign",
      "Cloud infrastructure migration",
      "Analytics dashboard",
      "Mobile banking experience",
      "Design system v2",
      "Customer onboarding flow",
    ],
    people: ["Olivia Chen", "James Wilson", "Amelia Reed", "Noah Patel"],
    plan: "starter",
  },
  {
    name: "Vertex Consulting",
    slug: "vertex",
    industry: "Strategy & consulting",
    color: "#881337",
    customers: [
      "Northstar Capital",
      "Briar Manufacturing",
      "Solace Energy",
      "Pinnacle Foods",
    ],
    projects: [
      "Operational excellence",
      "Market expansion strategy",
      "Leadership development",
      "Digital transformation",
    ],
    people: ["Sofia Martinez", "Ethan Brooks", "Mia Carter", "Liam Foster"],
    plan: "professional",
  },
  {
    name: "Nova Digital Solutions",
    slug: "nova",
    industry: "Creative & digital",
    color: "#E11D48",
    customers: [
      "Bloom Collective",
      "Lumen Studio",
      "Coastline Travel",
      "Juniper Goods",
    ],
    projects: [
      "Brand evolution",
      "E-commerce launch",
      "Campaign performance hub",
      "Content strategy",
    ],
    people: ["Isabella Stone", "Lucas Wright", "Ava Robinson", "Oliver Hayes"],
    plan: "starter",
  },
];
export async function provisionDemo(role = "owner") {
  const passwordHash = await bcrypt.hash(env.DEMO_PASSWORD, 12);
  return mongoose.connection.transaction(async (session) => {
    const sandbox = await M.Sandbox.insertMany(
      [
        {
          label: "Private visitor demo",
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      ],
      { session },
    );
    const sandboxId = sandbox[0]._id;
    const users = await M.User.insertMany(
      [
        {
          sandboxId,
          name: "Alex Morgan",
          email: "owner@workspaceos.demo",
          passwordHash,
          isDemo: true,
        },
      ],
      { session },
    );
    const user = users[0];
    const roles = await M.Role.find().session(session);
    const roleIds = Object.fromEntries(roles.map((r: any) => [r.key, r._id]));
    let firstOrg: any;
    for (const [orgIndex, def] of definitions.entries()) {
      const [org] = await M.Organization.insertMany(
        [
          {
            sandboxId,
            name: def.name,
            slug: def.slug,
            industry: def.industry,
            color: def.color,
            description: `Independent ${def.industry.toLowerCase()} workspace.`,
            website: `https://${def.slug}.example.com`,
          },
        ],
        { session },
      );
      firstOrg ??= org;
      const scope = { sandboxId, organizationId: org._id };
      await M.Membership.insertMany(
        [{ ...scope, userId: user._id, role: "owner", roleId: roleIds.owner }],
        { session },
      );
      const coworkers = await M.User.insertMany(
        def.people.map((name) => ({
          sandboxId,
          name,
          email: `${name.toLowerCase().replace(" ", ".")}@${def.slug}.example`,
          passwordHash,
          isDemo: true,
        })),
        { session },
      );
      await M.Membership.insertMany(
        coworkers.map((person: any, i: number) => ({
          ...scope,
          userId: person._id,
          role: i === 0 ? "manager" : "staff",
          roleId: roleIds[i === 0 ? "manager" : "staff"],
        })),
        { session },
      );
      await M.Subscription.insertMany(
        [
          {
            ...scope,
            plan: def.plan,
            status: "active",
            renewalAt: new Date(Date.now() + 30 * 86400000),
            history: [
              {
                plan: def.plan,
                at: new Date(),
                actor: "Workspace provisioner",
              },
            ],
          },
        ],
        { session },
      );
      const customers = await M.Customer.insertMany(
        def.customers.map((company, i) => ({
          ...scope,
          name: [
            "Sarah Mitchell",
            "Daniel Park",
            "Emma Thompson",
            "Benjamin Scott",
          ][i],
          email: `hello@${company.split(" ")[0].toLowerCase()}.example`,
          company,
          status: i === 3 ? "lead" : "active",
        })),
        { session },
      );
      const projects = await M.Project.insertMany(
        def.projects.map((name, i) => ({
          ...scope,
          name,
          description: [
            "A more connected experience for customers, from first visit to everyday use.",
            "Modernizing core services with a secure, scalable cloud foundation.",
            "Turning business data into clear, actionable insights.",
          ][i % 3],
          customerId: customers[i % 4]._id,
          status: i === 4 ? "completed" : i === 5 ? "planning" : "active",
          budgetCents: [2450000, 4200000, 1850000, 3200000, 1200000, 950000][i],
          progress: [68, 42, 85, 24, 100, 12][i],
          dueDate: new Date(Date.now() + (i + 2) * 86400000),
          color: ["indigo", "cyan", "amber", "violet"][i % 4],
        })),
        { session },
      );
      const taskNames = [
        "Review wireframe feedback",
        "Configure staging environment",
        "Finalize API documentation",
        "Complete accessibility review",
        "Prepare stakeholder presentation",
        "Implement authentication flow",
        "QA dashboard components",
        "Review deployment checklist",
        "Update project milestones",
      ];
      await M.Task.insertMany(
        taskNames.map((title, i) => ({
          ...scope,
          title,
          projectId: projects[i % projects.length]._id,
          assigneeId: coworkers[i % 4]._id,
          status: i % 3 === 0 ? "done" : i % 3 === 1 ? "in-progress" : "todo",
          priority: i % 4 === 0 ? "high" : "medium",
          dueDate: new Date(Date.now() + (i - 2) * 86400000),
        })),
        { session },
      );
      const invoices = await M.Invoice.insertMany(
        Array.from({ length: 8 }, (_, i) => ({
          ...scope,
          number: `INV-${2026}-${1001 + i}`,
          customerId: customers[i % 4]._id,
          description: `${def.projects[i % def.projects.length]} — milestone ${Math.floor(i / 4) + 1}`,
          amountCents: [
            820000, 1250000, 615000, 980000, 420000, 1520000, 340000, 760000,
          ][i],
          status: [
            "paid",
            "paid",
            "sent",
            "overdue",
            "paid",
            "draft",
            "sent",
            "paid",
          ][i],
          dueDate: new Date(Date.now() + (i - 2) * 86400000),
          createdAt: new Date(Date.now() - (7 - i) * 16 * 86400000),
        })),
        { session },
      );
      const onboarding = Buffer.from(
        `Welcome to ${def.name}.\nThis fictional workspace is isolated from other visitors.\nReview projects, invite colleagues, and explore secure tenant switching.`,
      );
      const discovery = Buffer.from(
        `Discovery notes for ${def.projects[0]}.\nObjectives: simplify customer journeys and improve operational visibility.\nMilestone review: next Tuesday.`,
      );
      await M.Document.insertMany(
        [
          {
            ...scope,
            name: "Workspace onboarding guide.txt",
            mime: "text/plain",
            content: onboarding,
            size: onboarding.length,
            uploadedBy: user._id,
            projectId: projects[0]._id,
          },
          {
            ...scope,
            name: "Project discovery notes.txt",
            mime: "text/plain",
            content: discovery,
            size: discovery.length,
            uploadedBy: user._id,
          },
        ],
        { session },
      );
      await M.UsageRecord.insertMany(
        [
          {
            ...scope,
            key: "projects",
            value: projects.filter((p: any) => p.status !== "completed").length,
          },
          { ...scope, key: "members", value: 5 },
        ],
        { session },
      );
      await M.Notification.insertMany(
        [
          {
            ...scope,
            title: "Your workspace is ready",
            body: `Welcome to ${def.name}. Explore your private demonstration.`,
          },
          {
            ...scope,
            title: "Milestone approaching",
            body: `${def.projects[0]} has a review coming up.`,
          },
        ],
        { session },
      );
      await M.AuditLog.insertMany(
        [
          {
            ...scope,
            actor: "Workspace provisioner",
            action: "organization.provisioned",
            details: "Private demo workspace created",
            resource: String(org._id),
          },
          {
            ...scope,
            actor: def.people[0],
            action: "project.updated",
            details: def.projects[0],
            resource: String(projects[0]._id),
          },
          {
            ...scope,
            actor: "Alex Morgan",
            action: "invoice.created",
            details: invoices[0].number,
            resource: String(invoices[0]._id),
          },
        ],
        { session },
      );
      if (orgIndex === 0)
        await M.Invitation.insertMany(
          [
            {
              ...scope,
              name: "Grace Kim",
              email: "grace.kim@apex.example",
              role: "viewer",
              invitedBy: user._id,
              expiresAt: new Date(Date.now() + 7 * 86400000),
            },
          ],
          { session },
        );
    }
    return { user, organizationId: firstOrg._id, sandboxId, role };
  });
}
export async function createOrganization(
  scope: any,
  user: any,
  input: any,
  session: any,
) {
  const role = await M.Role.findOne({ key: "owner" }).session(session);
  const [org] = await M.Organization.insertMany(
    [
      {
        sandboxId: scope.sandboxId,
        ...input,
        slug: `workspace-${randomBytes(6).toString("hex")}`,
        color: "#BE123C",
      },
    ],
    { session },
  );
  const nextScope = { sandboxId: scope.sandboxId, organizationId: org._id };
  await M.Membership.insertMany(
    [{ ...nextScope, userId: user._id, role: "owner", roleId: role._id }],
    { session },
  );
  await M.Subscription.insertMany(
    [
      {
        ...nextScope,
        plan: "starter",
        history: [{ plan: "starter", at: new Date(), actor: user.name }],
      },
    ],
    { session },
  );
  await M.UsageRecord.insertMany(
    [
      { ...nextScope, key: "members", value: 1 },
      { ...nextScope, key: "projects", value: 0 },
    ],
    { session },
  );
  return org;
}
