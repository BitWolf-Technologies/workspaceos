"use client";
import { useTenantScope } from "./tenant-context";

import { useEffect, useState } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  Circle,
  FileText,
  LockKeyhole,
  Plus,
  Search,
  Trash2,
  Pencil,
  ExternalLink,
  Receipt,
} from "lucide-react";

import { api, remove } from "@/lib/api";
import { date, money } from "@/lib/utils";
import { Button } from "./ui/button";
import { Dialog, Confirm } from "./ui/dialog";
import { RecordForm } from "./record-form";
import {
  Badge,
  Avatar,
  Empty,
  Loading,
  QueryError,
  Pagination,
} from "./shared";

import { ProjectTable, TaskLine } from "./overview";

import { businessWrite, taskWrite } from "./navigation";
export function Records({
  resource,
  me,
  onEdit,
  onNew,
}: {
  resource: string;
  me: any;
  onEdit: (v: any) => void;
  onNew: () => void;
}) {
  const scopeKey = useTenantScope();

  const [q, setQ] = useState(""),
    [status, setStatus] = useState(""),
    [sort, setSort] = useState("newest"),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<any>(null),
    [deleting, setDeleting] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [taskForm, setTaskForm] = useState(false);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: [scopeKey, resource, me.organizationId, q, status, sort, page],
    queryFn: () =>
      api(
        `/${resource}?${new URLSearchParams({ q, status, sort, page: String(page) })}`,
      ),
  });
  const refs = useQuery({
    queryKey: [scopeKey, "references"],
    queryFn: () => api("/dashboard"),
  });
  const writable =
    businessWrite(me.role) ||
    (["tasks", "documents"].includes(resource) && taskWrite(me.role));
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("record");
    if (id)
      api(`/${resource}/${id}`)
        .then(setSelected)
        .catch((e) => toast.error(e.message));
  }, [resource]);
  const options: Record<string, string[]> = {
    projects: ["planning", "active", "on-hold", "completed"],
    customers: ["active", "lead", "inactive"],
    tasks: ["todo", "in-progress", "done"],
    invoices: ["draft", "sent", "paid", "overdue"],
  };
  async function doDelete() {
    setBusy(true);
    try {
      await remove(`/${resource}/${deleting._id}`);
      setDeleting(null);
      setSelected(null);
      await client.invalidateQueries();
      toast.success("Record deleted");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const actions = (row: any) => (
    <div className="row-actions">
      {resource === "documents" ? (
        <a
          className="row-action"
          href={`/api/documents/${row._id}/content`}
          aria-label={`Download ${row.name}`}
        >
          <ArrowDownToLine size={16} />
        </a>
      ) : (
        <button
          className="row-action"
          aria-label={`Open ${row.name || row.title || row.number}`}
          onClick={() => setSelected(row)}
        >
          <ExternalLink size={16} />
        </button>
      )}
      {writable && (
        <>
          {resource !== "documents" && (
            <button
              className="row-action"
              aria-label={`Edit ${row.name || row.title || row.number}`}
              onClick={() => onEdit(row)}
            >
              <Pencil size={15} />
            </button>
          )}
          <button
            className="row-action danger"
            aria-label={`Delete ${row.name || row.title || row.number}`}
            onClick={() => setDeleting(row)}
          >
            <Trash2 size={15} />
          </button>
        </>
      )}
    </div>
  );
  return (
    <>
      <section className="panel records-panel">
        <div className="records-toolbar">
          <div className="table-search">
            <Search size={16} />
            <input
              aria-label={`Search ${resource}`}
              placeholder={`Search ${resource}…`}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="table-filters">
            {options[resource] && (
              <select
                aria-label="Filter status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {options[resource].map((s) => (
                  <option key={s} value={s}>
                    {s.replaceAll("-", " ")}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Sort records"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name A–Z</option>
              {resource === "invoices" && (
                <option value="amount">Highest amount</option>
              )}
            </select>
            {businessWrite(me.role) && resource !== "documents" && (
              <a
                className="button button-outline button-sm"
                href={`/api/export/${resource}`}
              >
                <ArrowDownToLine size={14} />
                <span>Export</span>
              </a>
            )}
          </div>
        </div>
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <QueryError error={query.error} retry={() => query.refetch()} />
        ) : !query.data.items.length ? (
          <Empty
            title={`No ${resource} found`}
            description={
              q || status
                ? "Try a different search or filter."
                : "Add your first record to get started."
            }
          >
            {writable && !q && !status && (
              <Button variant="outline" onClick={onNew}>
                <Plus size={16} /> Add {resource.slice(0, -1)}
              </Button>
            )}
          </Empty>
        ) : resource === "projects" ? (
          <ProjectTable
            projects={query.data.items}
            customers={refs.data?.customers || []}
            people={refs.data?.people || []}
            onSelect={setSelected}
          />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    {resource === "tasks"
                      ? "Task"
                      : resource === "invoices"
                        ? "Invoice"
                        : resource === "customers"
                          ? "Customer"
                          : "Document"}
                  </th>
                  <th>
                    {resource === "tasks"
                      ? "Project"
                      : resource === "invoices"
                        ? "Customer"
                        : resource === "customers"
                          ? "Email"
                          : "Type"}
                  </th>
                  <th>{resource === "documents" ? "Size" : "Status"}</th>
                  <th>
                    {resource === "invoices"
                      ? "Amount"
                      : resource === "tasks"
                        ? "Priority"
                        : "Created"}
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((r: any, i: number) => (
                  <tr key={r._id}>
                    <td>
                      <div className="record-name">
                        {resource === "customers" ? (
                          <Avatar name={r.company} index={i} />
                        ) : resource === "documents" ? (
                          <span className="file-icon">
                            <FileText size={20} />
                          </span>
                        ) : resource === "tasks" ? (
                          <Circle size={15} />
                        ) : (
                          <Receipt size={18} />
                        )}
                        <button
                          className="text-link"
                          onClick={() => setSelected(r)}
                        >
                          <strong>{r.name || r.title || r.number}</strong>
                          {resource === "customers" && (
                            <small>{r.company}</small>
                          )}
                          {resource === "invoices" && (
                            <small>{r.description}</small>
                          )}
                        </button>
                      </div>
                    </td>
                    <td>
                      {resource === "customers"
                        ? r.email
                        : resource === "tasks"
                          ? refs.data?.projects?.find(
                              (p: any) => p._id === r.projectId,
                            )?.name
                          : resource === "invoices"
                            ? refs.data?.customers?.find(
                                (c: any) => c._id === r.customerId,
                              )?.company
                            : r.mime.split("/")[1].toUpperCase()}
                    </td>
                    <td>
                      {resource === "documents" ? (
                        `${(r.size / 1024).toFixed(1)} KB`
                      ) : (
                        <Badge value={r.status} />
                      )}
                    </td>
                    <td>
                      {resource === "invoices" ? (
                        <strong>{money(r.amountCents)}</strong>
                      ) : resource === "tasks" ? (
                        <Badge value={r.priority} />
                      ) : (
                        date(r.createdAt)
                      )}
                    </td>
                    <td>{actions(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {query.data && <Pagination data={query.data} onChange={setPage} />}
      </section>
      {!writable && (
        <p className="access-note">
          <LockKeyhole size={14} /> Your {me.role} role has read access to{" "}
          {resource}. Switch roles in the demo bar to explore more.
        </p>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(v) => !v && setSelected(null)}
        title={
          selected?.name ||
          selected?.title ||
          selected?.number ||
          "Record details"
        }
        description={
          resource === "projects"
            ? "Project details and linked tasks."
            : "Private record in the active organization."
        }
        wide
      >
        {selected && (
          <>
            <div className="detail-meta">
              {selected.status && <Badge value={selected.status} />}
              <span>Created {date(selected.createdAt)}</span>
              <code>{selected._id}</code>
            </div>
            {selected.description && (
              <p className="detail-description">{selected.description}</p>
            )}
            <dl className="details-grid">
              {selected.budgetCents !== undefined && (
                <>
                  <dt>Project budget</dt>
                  <dd>{money(selected.budgetCents)}</dd>
                  <dt>Progress</dt>
                  <dd>{selected.progress}%</dd>
                </>
              )}
              {selected.amountCents && (
                <>
                  <dt>Amount</dt>
                  <dd>{money(selected.amountCents)}</dd>
                </>
              )}
              {selected.email && (
                <>
                  <dt>Email</dt>
                  <dd>{selected.email}</dd>
                </>
              )}
              {selected.dueDate && (
                <>
                  <dt>Due date</dt>
                  <dd>{date(selected.dueDate)}</dd>
                </>
              )}
            </dl>
            {resource === "projects" && (
              <>
                <div className="section-subheading">
                  <h3>Project tasks</h3>
                  {taskWrite(me.role) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setTaskForm(true)}
                    >
                      <Plus size={14} /> Add task
                    </Button>
                  )}
                </div>
                <div className="priorities">
                  {refs.data?.tasks
                    ?.filter((t: any) => t.projectId === selected._id)
                    .map((t: any) => (
                      <TaskLine
                        key={t._id}
                        task={t}
                        projects={refs.data.projects}
                        writable={taskWrite(me.role)}
                      />
                    ))}
                  {!refs.data?.tasks?.some(
                    (t: any) => t.projectId === selected._id,
                  ) && <p className="muted">No linked tasks yet.</p>}
                </div>
              </>
            )}
            {resource === "documents" && (
              <a
                className="button button-primary"
                href={`/api/documents/${selected._id}/content`}
              >
                <ArrowDownToLine size={16} /> Download private document
              </a>
            )}
            {writable && (
              <div className="form-actions">
                <Button variant="outline" onClick={() => setDeleting(selected)}>
                  <Trash2 size={15} /> Delete
                </Button>
                {resource !== "documents" && (
                  <Button
                    onClick={() => {
                      onEdit(selected);
                      setSelected(null);
                    }}
                  >
                    <Pencil size={15} /> Edit {resource.slice(0, -1)}
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </Dialog>
      {taskForm && selected && (
        <RecordForm
          resource="tasks"
          projectId={selected._id}
          onClose={() => setTaskForm(false)}
        />
      )}
      <Confirm
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        busy={busy}
        title="Delete this record?"
        description={
          resource === "projects"
            ? "This also deletes linked tasks and unlinks documents. This action cannot be undone."
            : "This action cannot be undone. Related records may prevent deletion."
        }
      />
    </>
  );
}
