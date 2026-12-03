"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";

import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CheckCircle2,
  FileText,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Users,
} from "lucide-react";

import { api, ApiError } from "@/lib/api";

import { Button } from "./ui/button";

import { Loading, QueryError } from "./shared";

export function SecurityLab({ me }: { me: any }) {
  const scopeKey = useTenantScope();

  const [target, setTarget] = useState(""),
    [record, setRecord] = useState(""),
    [result, setResult] = useState<any>(null),
    [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: [scopeKey, "security-projects"],
    queryFn: () => api("/projects?limit=100"),
  });
  const [actual, setActual] = useState<any>(null);
  async function run() {
    setBusy(true);
    setResult(null);
    try {
      try {
        const recordData = await api(`/projects/${record}`);
        setActual({ status: 200, record: recordData.name });
      } catch (e) {
        setActual({
          status: (e as ApiError).status,
          message: (e as Error).message,
        });
      }
      const response = await fetch("/api/auth/me");
      const session = await response.json();
      const probe = await fetch("/api/security/probe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": session.csrfToken,
        },
        body: JSON.stringify({ organizationId: target, recordId: record }),
      });
      const data = await probe.json();
      if (![200, 404].includes(probe.status)) throw new Error(data.error);
      setResult(data);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="security-intro">
        <span className="security-shield">
          <ShieldCheck size={38} />
        </span>
        <div>
          <span className="eyebrow">ISOLATION YOU CAN VERIFY</span>
          <h2>One platform. Clear boundaries.</h2>
          <p>
            Every API request derives its organization from a verified server
            session. A record ID alone never grants access.
          </p>
        </div>
        <span className="security-tag">
          <span className="live-dot" /> Server-enforced
        </span>
      </div>
      <div className="security-grid">
        <section className="panel security-panel">
          <div className="panel-heading">
            <div>
              <h2>Run a cross-tenant request</h2>
              <p>A real API request. A real authorization boundary.</p>
            </div>
            <LockKeyhole size={20} />
          </div>
          <div className="security-body">
            <ol className="steps">
              <li>Copy a project ID from the current workspace below.</li>
              <li>
                Switch to another workspace using the organization switcher.
              </li>
              <li>
                Paste the project ID, select its original workspace, and test
                access.
              </li>
            </ol>
            <label className="field">
              <span>Record’s original organization</span>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                <option value="">Select organization</option>
                {me.organizations.map((o: any) => (
                  <option key={o._id} value={o._id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Project record ID</span>
              <input
                value={record}
                onChange={(e) => setRecord(e.target.value)}
                placeholder="24-character MongoDB ObjectId"
                maxLength={24}
              />
            </label>
            <Button
              disabled={busy || !target || !/^[a-f\d]{24}$/i.test(record)}
              onClick={run}
            >
              {busy ? (
                <Loader2 size={16} className="spin" />
              ) : (
                <ShieldCheck size={16} />
              )}{" "}
              Test access boundary
            </Button>
            {result && (
              <div
                className={`probe-result ${result.rejected ? "rejected" : "authorized"}`}
                role="status"
              >
                <strong>
                  {result.rejected ? (
                    <ShieldCheck size={18} />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}
                  HTTP {actual?.status} ·{" "}
                  {result.rejected
                    ? "Access rejected"
                    : "Authorized in this workspace"}
                </strong>
                <p>{result.message}</p>
                <code>GET /api/projects/{record}</code>
                <p>
                  Direct endpoint response: {actual?.message || actual?.record}
                </p>
              </div>
            )}
          </div>
        </section>
        <section className="panel security-panel">
          <div className="panel-heading">
            <div>
              <h2>Current workspace records</h2>
              <p>Copy a real project identifier to test.</p>
            </div>
          </div>
          <div className="security-body">
            <p className="notice">
              Active tenant:{" "}
              <strong>
                {
                  me.organizations.find((o: any) => o._id === me.organizationId)
                    ?.name
                }
              </strong>
            </p>
            {query.isLoading ? (
              <Loading />
            ) : query.error ? (
              <QueryError error={query.error} retry={() => query.refetch()} />
            ) : (
              query.data?.items?.slice(0, 5).map((p: any) => (
                <div className="copy-record" key={p._id}>
                  <strong>{p.name}</strong>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(p._id);
                        toast.success(
                          "Project ID copied. Switch workspace to test.",
                        );
                      } catch {
                        setRecord(p._id);
                        toast.info(
                          "ID added to the test field. Copy it before switching.",
                        );
                      }
                    }}
                  >
                    <code>{p._id}</code>
                    <span>Copy</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
      <div className="security-features">
        {[
          {
            icon: LockKeyhole,
            title: "Verified tenant context",
            text: "Session → membership → scoped query. Supplied tenant IDs never override authorization.",
          },
          {
            icon: Users,
            title: "Role-based permissions",
            text: "Owner, manager, staff and viewer permissions are enforced by the API.",
          },
          {
            icon: FileText,
            title: "Private document access",
            text: "File contents require the same authenticated tenant scope as business records.",
          },
        ].map((c) => (
          <section className="panel" key={c.title}>
            <c.icon size={22} />
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </section>
        ))}
      </div>
    </>
  );
}
