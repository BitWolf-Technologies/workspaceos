"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Activity, LogOut } from "lucide-react";

import { api, post } from "@/lib/api";
import { date } from "@/lib/utils";
import { Button } from "./ui/button";

import { Logo, Badge, Loading, QueryError } from "./shared";

export function Platform({ me }: { me: any }) {
  const q = useQuery({
    queryKey: ["platform"],
    queryFn: () => api("/platform"),
  });
  const client = useQueryClient();
  return (
    <main className="platform-page">
      <header>
        <Logo />
        <span className="badge badge-owner">
          Restricted platform administrator
        </span>
        <Button
          variant="outline"
          onClick={async () => {
            try {
              await post("/auth/logout");
              client.clear();
              window.location.assign("/");
            } catch (e) {
              toast.error((e as Error).message);
            }
          }}
        >
          <LogOut size={15} /> Sign out {me.user.name.split(" ")[0]}
        </Button>
      </header>
      <div className="page-heading">
        <div>
          <h1>Platform overview</h1>
          <p>
            Aggregate infrastructure metadata. Individual tenant records are not
            exposed.
          </p>
        </div>
        <Button variant="outline" onClick={() => q.refetch()}>
          <Activity size={16} /> Refresh health
        </Button>
      </div>
      {q.isLoading ? (
        <Loading />
      ) : q.error ? (
        <QueryError error={q.error} retry={() => q.refetch()} />
      ) : (
        <>
          <div className="stats-grid">
            {[
              ["Organizations", q.data.organizations],
              ["Active tenants", q.data.activeTenants],
              ["Platform users", q.data.users],
              ["API errors (this process)", q.data.health.errors],
            ].map(([label, value]) => (
              <section className="stat-card" key={label}>
                <p>{label}</p>
                <strong className="platform-stat">{value}</strong>
              </section>
            ))}
          </div>
          <div className="security-grid">
            <section className="panel security-body">
              <h2>Subscription distribution</h2>
              {q.data.subscriptions.map((s: any) => (
                <p key={s._id} className="platform-row">
                  <span>{s._id}</span>
                  <strong>{s.count}</strong>
                </p>
              ))}
              <h2>Aggregate usage</h2>
              {q.data.usage.map((u: any) => (
                <p className="platform-row" key={u._id}>
                  <span>{u._id}</span>
                  <strong>{u.value}</strong>
                </p>
              ))}
            </section>
            <section className="panel security-body">
              <h2>Service health</h2>
              <p className="platform-row">
                Database <Badge value={q.data.health.database} />
              </p>
              <p>Process uptime: {q.data.health.uptimeSeconds}s</p>
              <h3>Recent provisioning</h3>
              {q.data.provisioning.map((p: any) => (
                <p key={p._id}>
                  {date(p.createdAt)} — organization provisioned
                </p>
              ))}
              <h3>Recent API errors</h3>
              {q.data.health.lastErrors.length ? (
                q.data.health.lastErrors.map((e: any) => (
                  <p key={e.requestId}>
                    {date(e.at)} · {e.path} · {e.requestId}
                  </p>
                ))
              ) : (
                <p>No server errors recorded in this process.</p>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
