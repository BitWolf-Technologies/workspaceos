"use client";
import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, Trash2 } from "lucide-react";

import { post, patch } from "@/lib/api";
import { initials } from "@/lib/utils";
import { Button } from "./ui/button";

import { Avatar } from "./shared";

export function Settings({
  me,
  org,
  onReset,
}: {
  me: any;
  org: any;
  onReset: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  async function save(e: React.FormEvent<HTMLFormElement>, isAccount = false) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      if (isAccount) await post("/account", { name: f.get("name") });
      else
        await patch("/organization", {
          name: f.get("name"),
          industry: f.get("industry"),
          website: f.get("website"),
          description: f.get("description"),
        });
      await client.invalidateQueries();
      toast.success("Settings saved");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="settings-layout">
      <section className="panel settings-panel">
        <div className="panel-heading">
          <div>
            <h2>Organization profile</h2>
            <p>The basics that make your workspace recognizable.</p>
          </div>
          <Building2 size={20} />
        </div>
        <form onSubmit={(e) => save(e)} className="record-form">
          <div
            className="profile-mark"
            style={{ background: "var(--chart-primary)" }}
          >
            {initials(org.name)}
          </div>
          <div className="form-grid">
            <label className="field">
              <span>Organization name</span>
              <input
                name="name"
                defaultValue={org.name}
                required
                minLength={2}
                maxLength={100}
                disabled={me.role !== "owner"}
              />
            </label>
            <label className="field">
              <span>Industry</span>
              <input
                name="industry"
                defaultValue={org.industry}
                required
                disabled={me.role !== "owner"}
              />
            </label>
          </div>
          <label className="field">
            <span>Website</span>
            <input
              name="website"
              type="url"
              defaultValue={org.website}
              disabled={me.role !== "owner"}
            />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea
              name="description"
              rows={3}
              defaultValue={org.description}
              disabled={me.role !== "owner"}
            />
          </label>
          <div className="form-actions">
            <Button disabled={busy || me.role !== "owner"}>
              {busy ? "Saving…" : "Save workspace settings"}
            </Button>
          </div>
          {me.role !== "owner" && (
            <p className="access-note">
              Only organization owners can update workspace settings.
            </p>
          )}
        </form>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading">
          <div>
            <h2>Your account</h2>
            <p>Your profile in this private sandbox.</p>
          </div>
        </div>
        <form className="record-form" onSubmit={(e) => save(e, true)}>
          <Avatar name={me.user.name} />
          <label className="field">
            <span>Display name</span>
            <input
              name="name"
              defaultValue={me.user.name}
              required
              minLength={2}
              maxLength={80}
            />
          </label>
          <label className="field">
            <span>Email address</span>
            <input value={me.user.email} readOnly />
          </label>
          <p className="notice">
            Demo identities are preconfigured. Roles can be explored from the
            demo bar.
          </p>
          <Button disabled={busy}>Update profile</Button>
        </form>
      </section>
      <section className="panel danger-zone">
        <div>
          <h2>Start fresh</h2>
          <p>
            Reset only your private demo. Other visitors and their workspaces
            are unaffected.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={onReset}
          disabled={me.role !== "owner"}
        >
          <Trash2 size={15} /> Reset demo data
        </Button>
      </section>
    </div>
  );
}
