import mongoose, { Schema } from "mongoose";
const ref = (name: string, required = true) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required,
});
const text = (max = 200) => ({
  type: String,
  trim: true,
  maxlength: max,
  required: true,
});
const tenant = {
  sandboxId: ref("Sandbox"),
  organizationId: ref("Organization"),
};
const make = (
  name: string,
  fields: Record<string, any>,
  indexes: Array<[Record<string, any>, Record<string, any>?]> = [],
) => {
  const schema = new Schema(fields, { timestamps: true, strict: "throw" });
  if ("organizationId" in fields)
    schema.index({ sandboxId: 1, organizationId: 1, createdAt: -1 });
  for (const [keys, options] of indexes) schema.index(keys, options);
  return mongoose.models[name] || mongoose.model(name, schema);
};
export const Sandbox = make("Sandbox", {
  expiresAt: { type: Date, required: true },
  label: text(),
});
export const Permission = make("Permission", {
  key: { ...text(), unique: true },
  description: text(),
});
export const Role = make("Role", {
  key: { ...text(), unique: true },
  permissions: [ref("Permission")],
});
export const User = make(
  "User",
  {
    sandboxId: ref("Sandbox", false),
    name: text(80),
    email: { ...text(), lowercase: true },
    passwordHash: { ...text(), select: false },
    isDemo: { type: Boolean, default: false },
    platformAdmin: { type: Boolean, default: false },
  },
  [[{ sandboxId: 1, email: 1 }, { unique: true }]],
);
export const Organization = make(
  "Organization",
  {
    sandboxId: ref("Sandbox"),
    name: text(100),
    slug: text(),
    industry: text(),
    website: { type: String, default: "" },
    description: { type: String, maxlength: 1000, default: "" },
    color: text(20),
  },
  [[{ sandboxId: 1, slug: 1 }, { unique: true }]],
);
export const Membership = make(
  "Membership",
  {
    ...tenant,
    userId: ref("User"),
    role: {
      type: String,
      enum: ["owner", "manager", "staff", "viewer"],
      required: true,
    },
    roleId: ref("Role"),
  },
  [[{ sandboxId: 1, organizationId: 1, userId: 1 }, { unique: true }]],
);
export const Plan = make("Plan", {
  key: { ...text(), unique: true },
  name: text(),
  members: { type: Number, required: true, min: 1 },
  projects: { type: Number, required: true, min: 1 },
  priceCents: { type: Number, min: 0, required: true },
});
export const Subscription = make(
  "Subscription",
  {
    ...tenant,
    plan: {
      type: String,
      enum: ["starter", "professional", "enterprise"],
      required: true,
    },
    status: { type: String, enum: ["active", "paused"], default: "active" },
    history: [{ plan: String, at: Date, actor: String }],
    renewalAt: Date,
  },
  [[{ organizationId: 1 }, { unique: true }]],
);
export const UsageRecord = make(
  "UsageRecord",
  { ...tenant, key: text(), value: { type: Number, min: 0, default: 0 } },
  [[{ organizationId: 1, key: 1 }, { unique: true }]],
);
export const Customer = make("Customer", {
  ...tenant,
  name: text(100),
  email: { ...text(), lowercase: true },
  company: text(),
  status: {
    type: String,
    enum: ["active", "lead", "inactive"],
    default: "active",
  },
});
export const Project = make("Project", {
  ...tenant,
  name: text(120),
  description: { type: String, maxlength: 2000, default: "" },
  customerId: ref("Customer", false),
  status: {
    type: String,
    enum: ["active", "planning", "completed", "on-hold"],
    default: "planning",
  },
  budgetCents: {
    type: Number,
    min: 0,
    max: 100000000000,
    default: 0,
    validate: Number.isSafeInteger,
  },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  dueDate: Date,
  color: { type: String, default: "indigo" },
});
export const Task = make("Task", {
  ...tenant,
  projectId: ref("Project"),
  title: text(),
  status: {
    type: String,
    enum: ["todo", "in-progress", "done"],
    default: "todo",
  },
  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium",
  },
  assigneeId: ref("User", false),
  dueDate: Date,
});
export const Document = make("Document", {
  ...tenant,
  name: text(150),
  projectId: ref("Project", false),
  mime: {
    type: String,
    enum: ["text/plain", "application/pdf", "image/png", "image/jpeg"],
    required: true,
  },
  size: { type: Number, min: 1, max: 2097152, required: true },
  content: { type: Buffer, select: false, required: true },
  uploadedBy: ref("User"),
});
export const Invoice = make(
  "Invoice",
  {
    ...tenant,
    number: text(40),
    customerId: ref("Customer"),
    description: text(),
    amountCents: {
      type: Number,
      min: 1,
      max: 100000000000,
      validate: Number.isSafeInteger,
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "sent", "paid", "overdue"],
      default: "draft",
    },
    dueDate: Date,
  },
  [[{ organizationId: 1, number: 1 }, { unique: true }]],
);
export const Invitation = make("Invitation", {
  ...tenant,
  name: text(80),
  email: { ...text(), lowercase: true },
  role: { type: String, enum: ["manager", "staff", "viewer"], required: true },
  status: {
    type: String,
    enum: ["pending", "accepted", "revoked"],
    default: "pending",
  },
  expiresAt: Date,
  invitedBy: ref("User"),
});
export const Notification = make("Notification", {
  ...tenant,
  title: text(),
  body: text(1000),
  read: { type: Boolean, default: false },
});
export const AuditLog = make("AuditLog", {
  ...tenant,
  actor: text(),
  action: text(),
  resource: { type: String },
  details: { type: String, maxlength: 1000 },
  requestId: String,
});
export const Session = make(
  "Session",
  {
    tokenHash: { ...text(), unique: true },
    userId: ref("User"),
    sandboxId: ref("Sandbox", false),
    organizationId: ref("Organization", false),
    roleOverride: {
      type: String,
      enum: ["owner", "manager", "staff", "viewer"],
    },
    expiresAt: { type: Date, required: true },
  },
  [[{ expiresAt: 1 }, { expireAfterSeconds: 0 }]],
);
export const Migration = make("Migration", {
  version: { ...text(), unique: true },
  appliedAt: Date,
});
export const resourceModels: Record<string, any> = {
  customers: Customer,
  projects: Project,
  tasks: Task,
  documents: Document,
  invoices: Invoice,
};
export const allModels = [
  Sandbox,
  Permission,
  Role,
  User,
  Organization,
  Membership,
  Plan,
  Subscription,
  UsageRecord,
  Customer,
  Project,
  Task,
  Document,
  Invoice,
  Invitation,
  Notification,
  AuditLog,
  Session,
  Migration,
];
