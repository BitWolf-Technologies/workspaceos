"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCheck,
  FolderKanban,
  Plus,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, patch } from "@/lib/api";
import { date, money } from "@/lib/utils";
import { Button } from "./ui/button";

import { Badge, Avatar, Empty, Loading, QueryError } from "./shared";

import { businessWrite, taskWrite, colors } from "./navigation";
export function Overview({
  me,
  org,
  onNew,
}: {
  me: any;
  org: any;
  onNew: () => void;
}) {
  const scopeKey = useTenantScope();

  const query = useQuery({
    queryKey: [scopeKey, "dashboard", org._id],
    queryFn: () => api("/dashboard"),
  });
  const [period, setPeriod] = useState("all");
  if (query.isLoading) return <Loading />;
  if (query.error)
    return <QueryError error={query.error} retry={() => query.refetch()} />;
  const d = query.data;
  const invoices = d.invoices.filter(
    (i: any) =>
      period === "all" ||
      new Date(i.createdAt).getTime() > Date.now() - Number(period) * 86400000,
  );
  const revenue = invoices
    .filter((i: any) => i.status === "paid")
    .reduce((a: number, i: any) => a + i.amountCents, 0);
  return (
    <>
      <div className="page-heading overview-heading">
        <div className="greeting-block">
          <div className="greeting">YOUR WORKSPACE, AT A GLANCE</div>
          <h1>
            Welcome back, {me.user.name.split(" ")[0]}{" "}
            <span className="wave">✦</span>
          </h1>
          <p>Here’s what’s happening at {org.name}.</p>
        </div>
        <div className="heading-actions">
          <span className="today">
            <CalendarDays size={15} />
            {new Date().toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          {businessWrite(me.role) && (
            <Button onClick={onNew}>
              <Plus size={17} /> New project
            </Button>
          )}
        </div>
      </div>
      <div className="stats-grid">
        <Stat
          label="Total revenue"
          value={money(d.stats.revenueCents)}
          icon={TrendingUp}
          color="indigo"
          note="From paid invoices"
        />
        <Stat
          label="Active projects"
          value={d.stats.activeProjects}
          icon={FolderKanban}
          color="cyan"
          note={`${d.projects.filter((p: any) => p.status === "completed").length} completed projects`}
        />
        <Stat
          label="Total customers"
          value={d.stats.customers}
          icon={Users}
          color="violet"
          note={`${d.customers.filter((c: any) => c.status === "active").length} active relationships`}
        />
        <Stat
          label="Open tasks"
          value={d.stats.openTasks}
          icon={CheckCheck}
          color="amber"
          note={`${d.tasks.filter((t: any) => t.status === "done").length} tasks completed`}
        />
      </div>
      <div className="chart-row">
        <section className="panel revenue-panel">
          <div className="panel-heading">
            <div>
              <h2>
                Revenue overview <span className="muted-dot" />
              </h2>
              <p>A closer look at your business performance</p>
            </div>
            <select
              className="compact-select"
              aria-label="Revenue period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="all">All time</option>
              <option value="90">Last 90 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </div>
          <div className="revenue-headline">
            <strong>{money(revenue)}</strong>
            <span>
              <span className="legend-dot" /> Paid revenue
            </span>
          </div>
          <RevenueChart invoices={invoices} />
        </section>
        <section className="panel task-summary">
          <div className="panel-heading">
            <div>
              <h2>Task overview</h2>
              <p>A little progress, every day.</p>
            </div>
            <Link href="/tasks" aria-label="View all tasks">
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height={178}>
              <PieChart>
                <Pie
                  isAnimationActive={false}
                  data={d.taskBreakdown}
                  dataKey="value"
                  innerRadius={60}
                  outerRadius={78}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={5}
                  stroke="none"
                >
                  {[
                    "var(--chart-accent)",
                    "var(--chart-primary)",
                    "var(--chart-secondary)",
                  ].map((c) => (
                    <Cell key={c} fill={c} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-label">
              <strong>{d.tasks.length}</strong>
              <span>Total tasks</span>
            </div>
          </div>
          <div className="task-legend">
            {d.taskBreakdown.map((t: any, i: number) => (
              <div key={t.name}>
                <span>
                  <i
                    style={{
                      background: [
                        "var(--chart-accent)",
                        "var(--chart-primary)",
                        "var(--chart-secondary)",
                      ][i],
                    }}
                  />
                  {["To do", "In progress", "Completed"][i]}
                </span>
                <strong>{t.value}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel projects-panel">
        <div className="panel-heading">
          <div>
            <h2>
              Projects in motion{" "}
              <span className="count-badge">
                {d.projects.filter((p: any) => p.status !== "completed").length}
              </span>
            </h2>
            <p>Great things happen one milestone at a time.</p>
          </div>
          <Link className="view-link" href="/projects">
            View all projects <ArrowRight size={14} />
          </Link>
        </div>
        <ProjectTable
          projects={d.projects
            .filter((p: any) => p.status !== "completed")
            .slice(0, 4)}
          customers={d.customers}
          people={d.people}
        />
      </section>
      <div className="bottom-row">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Your next priorities</h2>
              <p>Small steps. Meaningful progress.</p>
            </div>
            <Link className="view-link" href="/tasks">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="priorities">
            {d.tasks
              .filter((t: any) => t.status !== "done")
              .slice(0, 3)
              .map((t: any) => (
                <TaskLine
                  key={t._id}
                  task={t}
                  projects={d.projects}
                  writable={taskWrite(me.role)}
                />
              ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Workspace activity</h2>
              <p>Stay connected to what’s changed.</p>
            </div>
            <Link className="view-link" href="/activity">
              View log <ArrowRight size={14} />
            </Link>
          </div>
          <div className="activity-mini">
            {d.activity.slice(0, 3).map((a: any, i: number) => (
              <div key={a._id}>
                <Avatar name={a.actor} index={i} small />
                <p>
                  <strong>{a.actor}</strong>{" "}
                  {a.action.replaceAll(".", " ").replaceAll("-", " ")}
                  <span>
                    {a.details} <small>{date(a.createdAt)}</small>
                  </span>
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="isolation-banner">
        <span className="isolation-icon">
          <ShieldCheck size={26} />
        </span>
        <div>
          <strong>
            Shared infrastructure. Completely independent workspaces.
          </strong>
          <p>
            Your projects, documents and business data stay within {org.name}.
            See the architecture in action.
          </p>
        </div>
        <Link href="/security">
          Explore security lab <ArrowRight size={16} />
        </Link>
      </div>
    </>
  );
}
export function Stat({
  label,
  value,
  icon: Icon,
  color,
  note,
}: {
  label: string;
  value: string | number;
  icon: any;
  color: string;
  note: string;
}) {
  return (
    <section className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className={`stat-icon ${color}`}>
          <Icon size={18} />
        </span>
      </div>
      <div className="stat-value">
        <strong>{value}</strong>
      </div>
      <p>{note}</p>
    </section>
  );
}
export function RevenueChart({ invoices }: { invoices: any[] }) {
  const monthly = new Map<string, number>();
  for (let offset = 5; offset >= 0; offset--) {
    const value = new Date();
    value.setDate(1);
    value.setMonth(value.getMonth() - offset);
    monthly.set(
      `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`,
      0,
    );
  }
  for (const i of invoices) {
    if (i.status === "paid") {
      const key = i.createdAt.slice(0, 7);
      monthly.set(key, (monthly.get(key) || 0) + i.amountCents);
    }
  }
  const data = [...monthly].sort().map(([month, amount]) => ({
    month: new Date(`${month}-02`).toLocaleString("en-US", {
      month: "short",
    }),
    amount: amount / 100,
  }));
  return (
    <div
      className="revenue-chart"
      role="img"
      aria-label="Monthly paid invoice revenue chart"
    >
      <ResponsiveContainer width="100%" height={215}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--chart-primary)"
                stopOpacity={0.16}
              />
              <stop
                offset="100%"
                stopColor="var(--chart-primary)"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="4 5"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            dy={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
            tickFormatter={(v) => `$${v / 1000}k`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--panel)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              color: "var(--text)",
            }}
            formatter={(v) => [
              `$${Number(v).toLocaleString()}`,
              "Paid revenue",
            ]}
          />
          <Area
            isAnimationActive={false}
            type="monotone"
            dataKey="amount"
            stroke="var(--chart-primary)"
            strokeWidth={2.5}
            fill="url(#revenueFill)"
            activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--panel)" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function ProjectTable({
  projects,
  customers,
  people: _people,
  onSelect,
}: {
  projects: any[];
  customers: any[];
  people: any[];
  onSelect?: (p: any) => void;
}) {
  return (
    <div className="table-scroll">
      <table className="data-table project-table">
        <thead>
          <tr>
            <th>Project name</th>
            <th>Status</th>
            <th>Progress</th>
            <th>Budget</th>
            <th>Due date</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {projects.map((p: any, i: number) => (
            <tr key={p._id}>
              <td>
                <button
                  className="project-cell"
                  onClick={() =>
                    onSelect
                      ? onSelect(p)
                      : window.location.assign(`/projects?record=${p._id}`)
                  }
                >
                  <span className={`project-glyph glyph-${i % 4}`}>
                    <FolderKanban size={18} />
                  </span>
                  <span>
                    <strong>{p.name}</strong>
                    <small>
                      {customers.find((c: any) => c._id === p.customerId)
                        ?.company || "Internal project"}
                    </small>
                  </span>
                </button>
              </td>
              <td>
                <Badge value={p.status} />
              </td>
              <td>
                <div className="progress-cell">
                  <div className="progress-track">
                    <span
                      style={{
                        width: `${p.progress}%`,
                        background: colors[i % 4],
                      }}
                    />
                  </div>
                  <span>{p.progress}%</span>
                </div>
              </td>
              <td>{money(p.budgetCents)}</td>
              <td className="date-cell">{date(p.dueDate)}</td>
              <td>
                <button
                  className="row-action"
                  aria-label={`Open ${p.name}`}
                  onClick={() =>
                    onSelect
                      ? onSelect(p)
                      : window.location.assign(`/projects?record=${p._id}`)
                  }
                >
                  <ArrowUpRight size={17} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {projects.length === 0 && <Empty title="No projects yet" />}
    </div>
  );
}
export function TaskLine({
  task,
  projects,
  writable,
}: {
  task: any;
  projects: any[];
  writable: boolean;
}) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  return (
    <div className="task-line">
      <button
        className={`task-checkbox ${task.status === "done" ? "checked" : ""}`}
        disabled={!writable || busy}
        aria-label={`Mark ${task.title} ${task.status === "done" ? "incomplete" : "complete"}`}
        onClick={async () => {
          setBusy(true);
          try {
            await patch(`/tasks/${task._id}`, {
              status: task.status === "done" ? "todo" : "done",
            });
            await client.invalidateQueries();
            toast.success("Task updated");
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {task.status === "done" ? <Check size={13} /> : null}
      </button>
      <span>
        <strong>{task.title}</strong>
        <small>
          {projects.find((p: any) => p._id === task.projectId)?.name ||
            "Project task"}
        </small>
      </span>
      <Badge value={task.priority} />
    </div>
  );
}
