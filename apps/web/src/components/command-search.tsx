"use client";
import { useTenantScope } from "./tenant-context";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { ArrowUpRight, FileText, Search } from "lucide-react";

import { api } from "@/lib/api";

import { Dialog } from "./ui/dialog";

import { nav, tools } from "./navigation";
export function CommandSearch({ onClose }: { onClose: () => void }) {
  const scopeKey = useTenantScope();

  const [q, setQ] = useState("");
  const query = useQuery({
    queryKey: [scopeKey, "search", q],
    queryFn: () => api(`/search?q=${encodeURIComponent(q)}`),
    enabled: q.trim().length > 0,
  });
  const navigation = [...nav, ...tools].filter((n) =>
    n.label.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <Dialog
      open
      onOpenChange={(v) => !v && onClose()}
      title="Search your workspace"
      description="Search pages and records in your active organization."
    >
      <div className="command-input">
        <Search size={20} />
        <input
          autoFocus
          aria-label="Command search"
          placeholder="Find a project, customer, or page…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <kbd>ESC</kbd>
      </div>
      <div className="command-results">
        <span className="menu-label">PAGES</span>
        {navigation.map((n) => (
          <Link
            key={n.key}
            href={n.key === "overview" ? "/" : `/${n.key}`}
            onClick={onClose}
          >
            <n.icon size={17} />
            {n.label}
            <ArrowUpRight size={14} />
          </Link>
        ))}
        {q && (
          <>
            <span className="menu-label">WORKSPACE RECORDS</span>
            {query.isLoading ? (
              <p className="muted">Searching…</p>
            ) : query.error ? (
              <p className="form-error">{query.error.message}</p>
            ) : (
              query.data?.flatMap((group: any) =>
                group.items.map((r: any) => (
                  <Link
                    key={r._id}
                    href={`/${group.resource}?record=${r._id}`}
                    onClick={onClose}
                  >
                    <FileText size={17} />
                    <span>
                      {r.name || r.title || r.number}
                      <small>{group.resource}</small>
                    </span>
                    <ArrowUpRight size={14} />
                  </Link>
                )),
              )
            )}
            {query.data?.every((g: any) => !g.items.length) && (
              <p className="muted">No matching records in this workspace.</p>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
