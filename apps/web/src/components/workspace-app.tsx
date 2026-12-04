"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  ChevronRight,
  ChevronsUpDown,
  CircleHelp,
  Command,
  Ellipsis,
  Loader2,
  LockKeyhole,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sun,
  Trash2,
  Zap,
} from "lucide-react";

import { api, post, patch, ApiError } from "@/lib/api";
import { date, workspaceColor } from "@/lib/utils";
import { Button } from "./ui/button";
import { Dialog, Confirm } from "./ui/dialog";
import { RecordForm } from "./record-form";
import { Logo, Avatar, Empty, Loading, QueryError } from "./shared";
import { Login } from "./login";
import { Overview } from "./overview";
import { Records } from "./records";
import { Team } from "./team";
import { Reports, ActivityLog } from "./reports";
import { SecurityLab } from "./security-lab";
import { Subscription } from "./subscription";
import { Settings } from "./settings";
import { CommandSearch } from "./command-search";
import { Platform } from "./platform";
import { TenantProvider } from "./tenant-context";
import {
  nav,
  tools,
  labels,
  descriptions,
  businessWrite,
  taskWrite,
} from "./navigation";
export function WorkspaceApp({ section }: { section: string }) {
  const me = useQuery({ queryKey: ["me"], queryFn: () => api("/auth/me") });
  if (me.isLoading)
    return (
      <div className="boot">
        <Logo />
        <Loader2 className="spin" />
        <p>Connecting to your workspace…</p>
      </div>
    );
  if (me.error) {
    if (me.error instanceof ApiError && me.error.status === 401)
      return <Login />;
    return (
      <main className="fatal">
        <Logo />
        <QueryError error={me.error} retry={() => me.refetch()} />
      </main>
    );
  }
  if (me.data.user.platformAdmin) return <Platform me={me.data} />;
  return (
    <TenantProvider organizationId={me.data.organizationId} role={me.data.role}>
      <Workspace
        key={`${me.data.organizationId}-${me.data.role}`}
        me={me.data}
        section={section}
      />
    </TenantProvider>
  );
}
export function Workspace({ me, section }: { me: any; section: string }) {
  const client = useQueryClient();
  const health = useQuery({
    queryKey: ["health"],
    queryFn: () => api("/health"),
    refetchInterval: 60000,
  });
  const [mobile, setMobile] = useState(false),
    [switcher, setSwitcher] = useState(false),
    [command, setCommand] = useState(false),
    [notifications, setNotifications] = useState(false),
    [account, setAccount] = useState(false),
    [dark, setDark] = useState(false),
    [form, setForm] = useState<any>(null),
    [reset, setReset] = useState(false),
    [resetBusy, setResetBusy] = useState(false),
    [switchBusy, setSwitchBusy] = useState(false);
  const org = me.organizations.find((o: any) => o._id === me.organizationId);
  const { data: subscription } = useQuery({
    queryKey: ["subscription", me.organizationId],
    queryFn: () => api("/subscription"),
  });
  const alerts = useQuery({
    queryKey: ["notifications", me.organizationId],
    queryFn: () => api("/notifications"),
  });
  const unread = alerts.data?.filter((n: any) => !n.read).length || 0;
  useEffect(() => {
    const saved = localStorage.getItem("workspaceos-theme") === "dark";
    setDark(saved);
    document.documentElement.classList.toggle("dark", saved);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommand((v) => !v);
      }
      if (e.key === "Escape") {
        setMobile(false);
        setSwitcher(false);
        setAccount(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  async function switchOrg(id: string) {
    if (id === me.organizationId) {
      setSwitcher(false);
      return;
    }
    setSwitchBusy(true);
    try {
      await post("/auth/switch", { organizationId: id });
      client.clear();
      window.location.assign("/");
    } catch (e) {
      toast.error((e as Error).message);
      setSwitchBusy(false);
    }
  }
  async function switchRole(role: string) {
    try {
      await post("/auth/role", { role });
      client.clear();
      window.location.reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  async function logout() {
    try {
      await post("/auth/logout");
      client.clear();
      window.location.assign("/");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }
  const page = labels[section] && section !== "platform" ? section : "missing";
  return (
    <div className="app-layout">
      <button
        className={`sidebar-backdrop ${mobile ? "show" : ""}`}
        aria-label="Close navigation"
        onClick={() => setMobile(false)}
      />
      <aside
        className={`sidebar ${mobile ? "sidebar-open" : ""}`}
        tabIndex={0}
        aria-label="Workspace sidebar"
      >
        <Link href="/" className="brand-link">
          <Logo />
        </Link>
        <div className="org-switch">
          <button
            className="org-button"
            aria-expanded={switcher}
            onClick={() => setSwitcher(!switcher)}
          >
            <span
              aria-hidden="true"
              className="org-icon"
              style={{ background: workspaceColor(org.slug) }}
            >
              {org.slug[0].toUpperCase()}
            </span>
            <span>
              <strong>{org.name}</strong>
              <small>
                {subscription?.subscription?.plan || "Workspace"} plan
              </small>
            </span>
            <ChevronsUpDown size={15} />
          </button>
          {switcher && (
            <div className="org-menu">
              <span className="menu-label">SWITCH WORKSPACE</span>
              {me.organizations.map((o: any) => (
                <button
                  key={o._id}
                  disabled={switchBusy}
                  onClick={() => switchOrg(o._id)}
                >
                  <span
                    className="org-icon mini"
                    aria-hidden="true"
                    style={{ background: workspaceColor(o.slug) }}
                  >
                    {o.slug[0].toUpperCase()}
                  </span>
                  {o.name}
                  {o._id === org._id && <Check size={14} />}
                </button>
              ))}
              {me.role === "owner" && (
                <button
                  onClick={() => {
                    setForm({ resource: "organizations" });
                    setSwitcher(false);
                  }}
                >
                  <Plus size={16} /> Create workspace
                </button>
              )}
            </div>
          )}
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Workspace navigation">
          {nav.map((n) => (
            <Link
              key={n.key}
              className={`nav-item ${page === n.key ? "active" : ""}`}
              href={n.key === "overview" ? "/" : `/${n.key}`}
              onClick={() => setMobile(false)}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
              {n.key === "projects" && subscription?.usage && (
                <small>
                  {
                    subscription.usage.find((u: any) => u.key === "projects")
                      ?.value
                  }
                </small>
              )}
            </Link>
          ))}
        </nav>
        <div className="nav-label manage-label">MANAGE</div>
        <nav aria-label="Management navigation">
          {tools.map((n) => (
            <Link
              key={n.key}
              className={`nav-item ${page === n.key ? "active" : ""}`}
              href={`/${n.key}`}
              onClick={() => setMobile(false)}
            >
              <n.icon size={18} />
              {n.label}
              {n.key === "security" && <span className="tiny-new">LIVE</span>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-promo">
            <span>
              <Zap size={16} /> A little more room to grow
            </span>
            <p>More projects. More possibilities.</p>
            <Link href="/subscription">
              Explore plans <ArrowUpRight size={14} />
            </Link>
          </div>
          <button className="sidebar-help" onClick={() => setCommand(true)}>
            <CircleHelp size={18} />
            Find your way around
            <Command size={13} />
          </button>
          <div className="sidebar-account">
            <Avatar name={me.user.name} />
            <span>
              <strong>{me.user.name}</strong>
              <small>{me.role} account</small>
            </span>
            <button
              aria-label="Account settings"
              onClick={() => setAccount(!account)}
            >
              <Ellipsis size={20} />
            </button>
            {account && (
              <div className="account-menu">
                <strong>{me.user.email}</strong>
                <Link href="/settings" onClick={() => setAccount(false)}>
                  <Settings2 size={15} /> Account settings
                </Link>
                <button
                  onClick={() => {
                    setReset(true);
                    setAccount(false);
                  }}
                  disabled={me.role !== "owner"}
                >
                  <Trash2 size={15} /> Reset private demo
                </button>
                <button onClick={logout}>
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            )}
          </div>
          <div className="bitwolf-label">
            Demo Project — Developed by <strong>BIT-WOLF</strong>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-toggle"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </Button>
            <Building2 size={15} />
            <span>{org.name}</span>
            <ChevronRight size={13} />
            <strong>{labels[page] || "Not found"}</strong>
          </div>
          <div className="top-actions">
            <button
              className="command-trigger"
              onClick={() => setCommand(true)}
            >
              <Search size={16} />
              <span>Search anything…</span>
              <kbd>Ctrl K</kbd>
            </button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => {
                const next = !dark;
                setDark(next);
                document.documentElement.classList.toggle("dark", next);
                localStorage.setItem(
                  "workspaceos-theme",
                  next ? "dark" : "light",
                );
              }}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            <button
              className="notification-button"
              aria-label="Open notifications"
              onClick={() => setNotifications(true)}
            >
              <Bell size={19} />
              {unread > 0 && <span />}
            </button>
            <span className="top-divider" />
            <Avatar name={me.user.name} small />
          </div>
        </header>
        <div className="demo-bar">
          <span>
            <ShieldCheck size={14} />
            <strong>Private demo workspace</strong>
            <span className="demo-bar-detail">
              Your changes are isolated. Explore freely.
            </span>
          </span>
          <label>
            Viewing as{" "}
            <select
              aria-label="Demo role"
              value={me.role}
              onChange={(e) => switchRole(e.target.value)}
            >
              {["owner", "manager", "staff", "viewer"].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>
        <main className="page-content">
          {page === "overview" ? (
            <Overview
              me={me}
              org={org}
              onNew={() => setForm({ resource: "projects" })}
            />
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">{org.name}</div>
                  <h1>{labels[page] || "Page not found"}</h1>
                  <p>{descriptions[page]}</p>
                </div>
                {[
                  "customers",
                  "projects",
                  "tasks",
                  "documents",
                  "invoices",
                ].includes(page) &&
                  (businessWrite(me.role) ||
                    (["tasks", "documents"].includes(page) &&
                      taskWrite(me.role))) && (
                    <Button onClick={() => setForm({ resource: page })}>
                      <Plus size={17} />
                      {page === "documents"
                        ? "Upload document"
                        : `New ${page.slice(0, -1)}`}
                    </Button>
                  )}
                {page === "team" && businessWrite(me.role) && (
                  <Button onClick={() => setForm({ resource: "invitations" })}>
                    <Plus size={17} /> Invite member
                  </Button>
                )}
              </div>
              {[
                "customers",
                "projects",
                "tasks",
                "documents",
                "invoices",
              ].includes(page) && (
                <Records
                  key={page}
                  resource={page}
                  me={me}
                  onEdit={(record: any) => setForm({ resource: page, record })}
                  onNew={() => setForm({ resource: page })}
                />
              )}
              {page === "team" && <Team me={me} />}
              {page === "reports" && <Reports />}
              {page === "activity" && <ActivityLog />}
              {page === "security" && <SecurityLab me={me} />}
              {page === "subscription" && <Subscription me={me} />}{" "}
              {page === "settings" && (
                <Settings me={me} org={org} onReset={() => setReset(true)} />
              )}
              {page === "missing" && (
                <Empty title="This page doesn’t exist">
                  <Link href="/">Back to overview</Link>
                </Empty>
              )}
            </>
          )}
          <footer className="page-footer">
            <span>
              <span className="live-dot" />{" "}
              {health.data?.status === "healthy"
                ? "API & database connected"
                : health.isError
                  ? "Connection needs attention"
                  : "Checking connection…"}
            </span>
            <span>
              WorkspaceOS <span className="footer-separator">/</span> Built for
              better business.
            </span>
            <span>
              Secure by design <LockKeyhole size={12} />
            </span>
          </footer>
        </main>
      </div>
      {form && <RecordForm {...form} onClose={() => setForm(null)} />}
      {command && <CommandSearch onClose={() => setCommand(false)} />}
      <Dialog
        open={notifications}
        onOpenChange={setNotifications}
        title="Notification centre"
        description="Workspace updates. No external notifications are sent."
      >
        {alerts.isLoading ? (
          <Loading />
        ) : alerts.error ? (
          <QueryError error={alerts.error} retry={() => alerts.refetch()} />
        ) : (
          <div className="notification-list">
            {alerts.data?.map((n: any) => (
              <button
                key={n._id}
                className={n.read ? "read" : ""}
                onClick={async () => {
                  try {
                    await patch(`/notifications/${n._id}`, {});
                    await alerts.refetch();
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                <span className="notification-icon">
                  <Bell size={18} />
                </span>
                <span>
                  <strong>{n.title}</strong>
                  <p>{n.body}</p>
                  <small>
                    {date(n.createdAt)} ·{" "}
                    {n.read ? "Read" : "Click to mark read"}
                  </small>
                </span>
                {!n.read && <span className="unread-dot" />}
              </button>
            ))}
            {!alerts.data?.length && <Empty title="You’re all caught up" />}
          </div>
        )}
      </Dialog>
      <Confirm
        open={reset}
        onClose={() => setReset(false)}
        title="Reset your private demo?"
        description="This deletes only your sandbox, including all visitor changes. You can start a fresh demo immediately. Other visitors are unaffected."
        busy={resetBusy}
        onConfirm={async () => {
          setResetBusy(true);
          try {
            await post("/demo/reset", { confirm: "RESET" });
            client.clear();
            window.location.assign("/");
          } catch (e) {
            toast.error((e as Error).message);
            setResetBusy(false);
          }
        }}
      />
    </div>
  );
}
