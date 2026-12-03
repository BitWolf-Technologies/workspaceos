"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Building2, Check, Layers3, Zap } from "lucide-react";

import { api, post } from "@/lib/api";
import { date, money } from "@/lib/utils";
import { Button } from "./ui/button";
import { Confirm } from "./ui/dialog";

import { Badge, Loading, QueryError } from "./shared";

export function Subscription({ me }: { me: any }) {
  const scopeKey = useTenantScope();

  const client = useQueryClient();
  const query = useQuery({
    queryKey: [scopeKey, "subscription", me.organizationId],
    queryFn: () => api("/subscription"),
  });
  const [selected, setSelected] = useState<any>(null),
    [busy, setBusy] = useState(false);
  if (query.isLoading) return <Loading />;
  if (query.error)
    return <QueryError error={query.error} retry={() => query.refetch()} />;
  const { subscription, plans, usage } = query.data;
  const current = plans.find((p: any) => p.key === subscription.plan);
  return (
    <>
      <div className="subscription-current panel">
        <div className="current-plan-icon">
          <Zap size={24} />
        </div>
        <div>
          <span className="mini-label">YOUR CURRENT PLAN</span>
          <h2>
            {current.name} <Badge value={subscription.status} />
          </h2>
          <p>All the essentials for a connected, productive team.</p>
        </div>
        <div className="current-price">
          <strong>{money(current.priceCents)}</strong>
          <span>/ month · simulated</span>
        </div>
      </div>
      <div className="usage-grid">
        {["members", "projects"].map((key) => (
          <section className="panel usage-card" key={key}>
            <div>
              <h3>{key === "members" ? "Team members" : "Active projects"}</h3>
              <strong>
                {usage.find((u: any) => u.key === key)?.value || 0}{" "}
                <span>/ {current[key]}</span>
              </strong>
            </div>
            <div className="progress-track">
              <span
                style={{
                  width: `${Math.min(100, ((usage.find((u: any) => u.key === key)?.value || 0) / current[key]) * 100)}%`,
                }}
              />
            </div>
            <p>Limits are enforced by atomic database updates.</p>
          </section>
        ))}
      </div>
      <div className="section-subheading">
        <h2>Make room for what’s next</h2>
        <span className="notice-inline">
          All upgrades are simulated. No payment required.
        </span>
      </div>
      <div className="pricing-grid">
        {plans.map((p: any) => (
          <section
            className={`panel pricing-card ${p.key === "professional" ? "featured" : ""}`}
            key={p.key}
          >
            {p.key === "professional" && (
              <span className="recommended">ROOM TO GROW</span>
            )}
            <span className="pricing-icon">
              {p.key === "starter" ? (
                <Layers3 size={22} />
              ) : p.key === "professional" ? (
                <Zap size={22} />
              ) : (
                <Building2 size={22} />
              )}
            </span>
            <h3>{p.name}</h3>
            <p>
              {p.key === "starter"
                ? "For small teams doing big things."
                : p.key === "professional"
                  ? "For businesses building momentum."
                  : "For ambitious, established teams."}
            </p>
            <div className="price">
              <strong>{money(p.priceCents)}</strong>
              <span>/ month</span>
            </div>
            <ul>
              <li>
                <Check size={16} />
                {p.members} team members
              </li>
              <li>
                <Check size={16} />
                {p.projects} active projects
              </li>
              <li>
                <Check size={16} />
                Tenant-scoped business modules
              </li>
              <li>
                <Check size={16} />
                Private documents & audit history
              </li>
            </ul>
            <Button
              variant={p.key === "professional" ? "default" : "outline"}
              disabled={subscription.plan === p.key || me.role !== "owner"}
              onClick={() => setSelected(p)}
            >
              {subscription.plan === p.key
                ? "Current plan"
                : `Choose ${p.name}`}{" "}
              {subscription.plan !== p.key && <ArrowRight size={15} />}
            </Button>
          </section>
        ))}
      </div>
      <section className="panel history-panel">
        <div className="panel-heading">
          <h2>Subscription history</h2>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Changed by</th>
                <th>Date</th>
                <th>Payment</th>
              </tr>
            </thead>
            <tbody>
              {[...subscription.history].reverse().map((h: any, i: number) => (
                <tr key={i}>
                  <td className="capitalize">{h.plan}</td>
                  <td>{h.actor}</td>
                  <td>{date(h.at)}</td>
                  <td>
                    <span className="badge badge-draft">Simulated</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Confirm
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`Switch to ${selected?.name}?`}
        description="Your usage limits will update immediately. This is a demonstration; no payment will be processed. Downgrades are rejected if your current usage exceeds the new limits."
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            await post("/subscription/upgrade", { plan: selected.key });
            setSelected(null);
            await client.invalidateQueries();
            toast.success("Plan updated — no payment processed");
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
