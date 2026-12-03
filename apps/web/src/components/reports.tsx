"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";

import { useQuery } from "@tanstack/react-query";

import {
  CheckCircle2,
  FolderKanban,
  ShieldCheck,
  TrendingUp,
  Receipt,
} from "lucide-react";

import { api } from "@/lib/api";
import { money } from "@/lib/utils";

import { Avatar, Loading, QueryError, Pagination } from "./shared";

import { Stat, RevenueChart } from "./overview";

export function Reports() {
  const scopeKey = useTenantScope();

  const q = useQuery({
    queryKey: [scopeKey, "reports"],
    queryFn: () => api("/reports"),
  });
  if (q.isLoading) return <Loading />;
  if (q.error) return <QueryError error={q.error} retry={() => q.refetch()} />;
  const d = q.data;
  return (
    <>
      <div className="stats-grid">
        <Stat
          label="Collected revenue"
          value={money(d.stats.revenueCents)}
          icon={TrendingUp}
          color="indigo"
          note="Paid invoices only"
        />
        <Stat
          label="Outstanding"
          value={money(d.stats.outstandingCents)}
          icon={Receipt}
          color="amber"
          note="Sent and overdue invoices"
        />
        <Stat
          label="Project budget"
          value={money(
            d.projects.reduce((s: number, p: any) => s + p.budgetCents, 0),
          )}
          icon={FolderKanban}
          color="cyan"
          note="Across all projects"
        />
        <Stat
          label="Task completion"
          value={`${d.tasks.length ? Math.round((d.tasks.filter((t: any) => t.status === "done").length / d.tasks.length) * 100) : 0}%`}
          icon={CheckCircle2}
          color="violet"
          note="Completed tasks / total tasks"
        />
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Collected revenue by month</h2>
            <p>Calculated from this workspace’s paid invoices</p>
          </div>
        </div>
        <RevenueChart invoices={d.invoices} />
      </section>
      <section className="panel report-table">
        <div className="panel-heading">
          <h2>Customer revenue</h2>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Invoiced</th>
                <th>Collected</th>
                <th>Projects</th>
              </tr>
            </thead>
            <tbody>
              {d.customers.map((c: any) => (
                <tr key={c._id}>
                  <td>
                    <strong>{c.company}</strong>
                  </td>
                  <td>
                    {money(
                      d.invoices
                        .filter((i: any) => i.customerId === c._id)
                        .reduce((s: number, i: any) => s + i.amountCents, 0),
                    )}
                  </td>
                  <td>
                    {money(
                      d.invoices
                        .filter(
                          (i: any) =>
                            i.customerId === c._id && i.status === "paid",
                        )
                        .reduce((s: number, i: any) => s + i.amountCents, 0),
                    )}
                  </td>
                  <td>
                    {
                      d.projects.filter((p: any) => p.customerId === c._id)
                        .length
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
export function ActivityLog() {
  const scopeKey = useTenantScope();

  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: [scopeKey, "audit", page],
    queryFn: () => api(`/audit?page=${page}`),
  });
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Organization audit trail</h2>
          <p>Server-recorded actions, scoped to your active workspace.</p>
        </div>
        <ShieldCheck size={20} />
      </div>
      {q.isLoading ? (
        <Loading />
      ) : q.error ? (
        <QueryError error={q.error} retry={() => q.refetch()} />
      ) : (
        <>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Details</th>
                  <th>Recorded</th>
                </tr>
              </thead>
              <tbody>
                {q.data.items.map((a: any, i: number) => (
                  <tr key={a._id}>
                    <td>
                      <div className="record-name">
                        <Avatar name={a.actor} index={i} small />
                        {a.actor}
                      </div>
                    </td>
                    <td>
                      <code>{a.action}</code>
                    </td>
                    <td>{a.details || "—"}</td>
                    <td>{new Date(a.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination data={q.data} onChange={setPage} />
        </>
      )}
    </section>
  );
}
