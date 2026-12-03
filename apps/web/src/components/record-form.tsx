"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { UploadCloud } from "lucide-react";
import { api, post, patch } from "@/lib/api";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";
const schema = z.object({
  name: z.string().trim().min(2, "Enter at least two characters").max(150),
  email: z.string().optional(),
  company: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  customerId: z.string().optional(),
  projectId: z.string().optional(),
  assigneeId: z.string().optional(),
  amount: z.string().optional(),
  progress: z.coerce.number().min(0).max(100).optional(),
  priority: z.string().optional(),
  dueDate: z.string().optional(),
  role: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;
const singular: Record<string, string> = {
  projects: "project",
  customers: "customer",
  tasks: "task",
  invoices: "invoice",
  documents: "document",
  invitations: "invitation",
  organizations: "workspace",
};
export function RecordForm({
  resource,
  record,
  onClose,
  projectId,
}: {
  resource: string;
  record?: any;
  onClose: () => void;
  projectId?: string;
}) {
  const scopeKey = useTenantScope();

  const client = useQueryClient();
  const [busy, setBusy] = useState(false),
    [file, setFile] = useState<File | null>(null),
    [error, setError] = useState("");
  const { data: refs } = useQuery({
    queryKey: [scopeKey, "references"],
    queryFn: () => api("/dashboard"),
  });
  const form = useForm<Values>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      name: record?.name || record?.title || record?.number || "",
      email: record?.email || "",
      company: record?.company || "",
      description: record?.description || "",
      status:
        record?.status ||
        {
          projects: "planning",
          customers: "active",
          tasks: "todo",
          invoices: "draft",
        }[resource],
      customerId: record?.customerId || "",
      projectId: projectId || record?.projectId || "",
      assigneeId: record?.assigneeId || "",
      amount: String((record?.budgetCents || record?.amountCents || 0) / 100),
      progress: record?.progress || 0,
      priority: record?.priority || "medium",
      dueDate: record?.dueDate?.slice(0, 10) || "",
      role: "viewer",
      industry: record?.industry || "Technology",
      website: record?.website || "",
    },
  });
  const register = form.register;
  async function submit(values: Values) {
    setBusy(true);
    setError("");
    try {
      const dueDate = values.dueDate
        ? new Date(`${values.dueDate}T12:00:00Z`).toISOString()
        : null;
      const cents = Math.round(Number(values.amount || 0) * 100);
      if (!Number.isSafeInteger(cents) || cents < 0)
        throw new Error("Enter a valid amount");
      let body: any;
      if (resource === "projects")
        body = {
          name: values.name,
          description: values.description,
          status: values.status,
          customerId: values.customerId || null,
          budgetCents: cents,
          progress: Number(values.progress),
          dueDate,
        };
      if (resource === "customers")
        body = {
          name: values.name,
          email: values.email,
          company: values.company,
          status: values.status,
        };
      if (resource === "tasks")
        body = {
          title: values.name,
          projectId: values.projectId,
          assigneeId: values.assigneeId || null,
          status: values.status,
          priority: values.priority,
          dueDate,
        };
      if (resource === "invoices")
        body = {
          number: values.name,
          customerId: values.customerId,
          description: values.description,
          amountCents: cents,
          status: values.status,
          dueDate,
        };
      if (resource === "invitations")
        body = { name: values.name, email: values.email, role: values.role };
      if (resource === "organizations")
        body = {
          name: values.name,
          industry: values.industry,
          website: values.website,
          description: values.description,
        };
      if (resource === "documents") {
        if (!file) throw new Error("Choose a document to upload");
        if (file.size > 2097152)
          throw new Error("Maximum document size is 2 MB");
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (const byte of bytes) binary += String.fromCharCode(byte);
        body = {
          name: values.name,
          mime: file.type || "text/plain",
          content: window.btoa(binary),
          projectId: values.projectId || null,
        };
      }
      if (record) await patch(`/${resource}/${record._id}`, body);
      else await post(`/${resource}`, body);
      await client.invalidateQueries();
      toast.success(`${singular[resource]} ${record ? "updated" : "created"}`);
      onClose();
      if (resource === "organizations") window.location.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const field = (
    key: keyof Values,
    label: string,
    type = "text",
    extra: any = {},
  ) => (
    <label className="field" key={key}>
      <span>{label}</span>
      <input aria-label={label} type={type} {...register(key)} {...extra} />
      {form.formState.errors[key] && (
        <small className="form-error">
          {String(form.formState.errors[key]?.message)}
        </small>
      )}
    </label>
  );
  const select = (
    key: keyof Values,
    label: string,
    options: Array<{ value: string; label: string }>,
  ) => (
    <label className="field" key={key}>
      <span>{label}</span>
      <select aria-label={label} {...register(key)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const opts = (items: string[]) =>
    items.map((value) => ({
      value,
      label: value.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase()),
    }));
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title={`${record ? "Edit" : "New"} ${singular[resource]}`}
      description={
        resource === "invitations"
          ? "Delivered to the simulated inbox. No real email is sent."
          : resource === "documents"
            ? "Private storage · PDF, PNG, JPEG or text · up to 2 MB"
            : "Saved securely to your active organization."
      }
    >
      <form onSubmit={form.handleSubmit(submit)} className="record-form">
        {field(
          "name",
          resource === "invoices"
            ? "Invoice number"
            : resource === "tasks"
              ? "Task title"
              : resource === "customers"
                ? "Contact name"
                : resource === "documents"
                  ? "Document name"
                  : "Name",
          "text",
          { required: true },
        )}
        {(resource === "customers" || resource === "invitations") &&
          field("email", "Email address", "email", { required: true })}
        {resource === "customers" &&
          field("company", "Company", "text", { required: true })}
        {["projects", "invoices", "organizations"].includes(resource) && (
          <label className="field">
            <span>Description</span>
            <textarea
              {...register("description")}
              rows={3}
              required={resource === "invoices"}
            />
          </label>
        )}
        {["projects", "invoices"].includes(resource) &&
          select("customerId", "Customer", [
            ...(resource === "projects"
              ? [{ value: "", label: "No customer" }]
              : [{ value: "", label: "Select customer" }]),
            ...(refs?.customers || []).map((c: any) => ({
              value: c._id,
              label: c.company,
            })),
          ])}
        {["tasks", "documents"].includes(resource) &&
          select("projectId", "Project", [
            {
              value: "",
              label:
                resource === "tasks" ? "Select project" : "Workspace document",
            },
            ...(refs?.projects || []).map((p: any) => ({
              value: p._id,
              label: p.name,
            })),
          ])}
        {resource === "tasks" &&
          select("assigneeId", "Assignee", [
            { value: "", label: "Unassigned" },
            ...(refs?.people || []).map((p: any) => ({
              value: p._id,
              label: p.name,
            })),
          ])}
        <div className="form-grid">
          {["projects", "invoices"].includes(resource) &&
            field(
              "amount",
              resource === "projects" ? "Budget (USD)" : "Amount (USD)",
              "number",
              { min: 0, step: "0.01" },
            )}
          {["projects", "tasks", "invoices"].includes(resource) &&
            field("dueDate", "Due date", "date")}
          {resource === "projects" &&
            field("progress", "Progress (%)", "number", { min: 0, max: 100 })}
          {["projects", "customers", "tasks", "invoices"].includes(resource) &&
            select(
              "status",
              "Status",
              opts(
                (
                  {
                    projects: ["planning", "active", "on-hold", "completed"],
                    customers: ["active", "lead", "inactive"],
                    tasks: ["todo", "in-progress", "done"],
                    invoices: ["draft", "sent", "paid", "overdue"],
                  } as any
                )[resource],
              ),
            )}
          {resource === "tasks" &&
            select("priority", "Priority", opts(["low", "medium", "high"]))}
        </div>
        {resource === "invitations" &&
          select(
            "role",
            "Workspace role",
            opts(["viewer", "staff", "manager"]),
          )}
        {resource === "organizations" && (
          <>
            {field("industry", "Industry")}
            {field("website", "Website", "url")}
          </>
        )}
        {resource === "documents" && (
          <label className="upload-zone">
            <UploadCloud size={30} />
            <strong>{file?.name || "Choose a private document"}</strong>
            <span>Files are accessible only in this workspace</span>
            <input
              type="file"
              aria-label="Choose document"
              accept=".txt,.pdf,.png,.jpg,.jpeg"
              onChange={(e) => {
                const next = e.target.files?.[0];
                if (next) {
                  setFile(next);
                  form.setValue("name", next.name);
                }
              }}
            />
          </label>
        )}
        {resource === "invoices" && (
          <p className="notice">
            Invoice status changes are simulated. No payment is collected and no
            email is sent.
          </p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button disabled={busy}>
            {busy
              ? "Saving…"
              : resource === "invitations"
                ? "Send simulated invitation"
                : resource === "documents"
                  ? "Upload document"
                  : `${record ? "Save" : "Create"} ${singular[resource]}`}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
