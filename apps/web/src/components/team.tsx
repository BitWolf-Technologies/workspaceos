"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, Search, Trash2 } from "lucide-react";

import { api, post, patch, remove } from "@/lib/api";
import { date } from "@/lib/utils";
import { Button } from "./ui/button";
import { Confirm } from "./ui/dialog";

import { Badge, Avatar, Empty, Loading, QueryError } from "./shared";

import { businessWrite } from "./navigation";
export function Team({ me }: { me: any }) {
  const scopeKey = useTenantScope();

  const client = useQueryClient();
  const members = useQuery({
    queryKey: [scopeKey, "members"],
    queryFn: () => api("/members"),
  });
  const invitations = useQuery({
    queryKey: [scopeKey, "invitations"],
    queryFn: () => api("/invitations"),
    enabled: businessWrite(me.role),
  });
  const [tab, setTab] = useState("members"),
    [q, setQ] = useState(""),
    [deleting, setDeleting] = useState<any>(null),
    [busy, setBusy] = useState(false);
  async function action(fn: () => Promise<any>, message: string) {
    setBusy(true);
    try {
      await fn();
      await client.invalidateQueries();
      toast.success(message);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <div className="records-toolbar">
        <div className="tabs">
          <button
            className={tab === "members" ? "selected" : ""}
            onClick={() => setTab("members")}
          >
            Members <span>{members.data?.length || 0}</span>
          </button>
          {businessWrite(me.role) && (
            <button
              className={tab === "inbox" ? "selected" : ""}
              onClick={() => setTab("inbox")}
            >
              Simulated inbox <Mail size={15} />
            </button>
          )}
        </div>
        <div className="table-search">
          <Search size={16} />
          <input
            placeholder="Search team…"
            aria-label="Search team"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      {tab === "members" ? (
        members.isLoading ? (
          <Loading />
        ) : members.error ? (
          <QueryError error={members.error} retry={() => members.refetch()} />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team member</th>
                  <th>Email address</th>
                  <th>Role</th>
                  <th>Access</th>
                  {me.role === "owner" && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {members.data
                  ?.filter((m: any) =>
                    `${m.user.name} ${m.user.email}`
                      .toLowerCase()
                      .includes(q.toLowerCase()),
                  )
                  .map((m: any, i: number) => (
                    <tr key={m._id}>
                      <td>
                        <div className="record-name">
                          <Avatar name={m.user.name} index={i} />
                          <strong>
                            {m.user.name}
                            {m.userId === me.user.id && <small> (you)</small>}
                          </strong>
                        </div>
                      </td>
                      <td>{m.user.email}</td>
                      <td>
                        {me.role === "owner" && m.role !== "owner" ? (
                          <select
                            aria-label={`Role for ${m.user.name}`}
                            value={m.role}
                            disabled={busy}
                            onChange={(e) =>
                              action(
                                () =>
                                  patch(`/members/${m._id}`, {
                                    role: e.target.value,
                                  }),
                                "Role updated",
                              )
                            }
                          >
                            {["manager", "staff", "viewer"].map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge value={m.role} />
                        )}
                      </td>
                      <td>
                        <span className="active-access">
                          <span className="live-dot" /> Active
                        </span>
                      </td>
                      {me.role === "owner" && (
                        <td>
                          {m.role !== "owner" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Remove ${m.user.name}`}
                              onClick={() => setDeleting(m)}
                            >
                              <Trash2 size={15} />
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="inbox">
          <p className="notice">
            <Mail size={16} /> Safe simulation: these invitations never leave
            WorkspaceOS. Accepting adds a fictional member and checks your
            plan’s member limit.
          </p>
          {invitations.isLoading ? (
            <Loading />
          ) : invitations.error ? (
            <QueryError
              error={invitations.error}
              retry={() => invitations.refetch()}
            />
          ) : (
            invitations.data
              ?.filter((i: any) =>
                `${i.name} ${i.email}`.toLowerCase().includes(q.toLowerCase()),
              )
              .map((i: any) => (
                <div className="invite-card" key={i._id}>
                  <span className="invite-icon">
                    <Mail size={20} />
                  </span>
                  <div>
                    <strong>{i.name}</strong>
                    <p>
                      {i.email} <span>· {i.role}</span>
                    </p>
                    <small>Expires {date(i.expiresAt)}</small>
                  </div>
                  <Badge value={i.status} />
                  {i.status === "pending" && (
                    <div className="row-actions">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          action(
                            () => remove(`/invitations/${i._id}`),
                            "Invitation revoked",
                          )
                        }
                      >
                        Revoke
                      </Button>
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          action(
                            () => post(`/invitations/${i._id}/accept`),
                            "Invitation accepted",
                          )
                        }
                      >
                        Simulate acceptance
                      </Button>
                    </div>
                  )}
                </div>
              ))
          )}
          {!invitations.data?.length && (
            <Empty
              title="No invitations yet"
              description="Invite a fictional colleague to see the simulated inbox."
            />
          )}
        </div>
      )}
      <Confirm
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Remove workspace member?"
        description="Their access to this organization will be revoked and assigned tasks will become unassigned."
        busy={busy}
        onConfirm={() =>
          action(async () => {
            await remove(`/members/${deleting._id}`);
            setDeleting(null);
          }, "Member removed")
        }
      />
    </section>
  );
}
