import { z } from "zod";
const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid record identifier");
const name = z.string().trim().min(2).max(120);
const date = z.string().datetime().nullable().optional();
const money = z.number().int().min(0).max(100000000000);
export const schemas: Record<string, z.ZodObject<any>> = {
  customers: z.object({
    name,
    email: z.email().max(200),
    company: name,
    status: z.enum(["active", "lead", "inactive"]).default("active"),
  }),
  projects: z.object({
    name,
    description: z.string().trim().max(2000).default(""),
    customerId: id.nullable().optional(),
    status: z
      .enum(["active", "planning", "completed", "on-hold"])
      .default("planning"),
    budgetCents: money.default(0),
    progress: z.number().int().min(0).max(100).default(0),
    dueDate: date,
  }),
  tasks: z.object({
    title: name,
    projectId: id,
    assigneeId: id.nullable().optional(),
    status: z.enum(["todo", "in-progress", "done"]).default("todo"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    dueDate: date,
  }),
  documents: z.object({
    name: z.string().trim().min(1).max(150),
    projectId: id.nullable().optional(),
    mime: z.enum(["text/plain", "application/pdf", "image/png", "image/jpeg"]),
    content: z
      .string()
      .min(4)
      .max(2796204)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  }),
  invoices: z.object({
    number: z.string().trim().min(3).max(40),
    customerId: id,
    description: name,
    amountCents: money.min(1),
    status: z.enum(["draft", "sent", "paid", "overdue"]).default("draft"),
    dueDate: date,
  }),
};
export const organizationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  industry: name,
  description: z.string().trim().max(1000).default(""),
  website: z
    .union([
      z.url().refine((v) => /^https?:/.test(v), "Use an HTTP URL"),
      z.literal(""),
    ])
    .default(""),
});
export const invitationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(200),
  role: z.enum(["manager", "staff", "viewer"]),
});
export const objectId = id;
