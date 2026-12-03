"use client";

import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Layers3,
  ShieldX,
} from "lucide-react";

import { initials } from "@/lib/utils";
import { Button } from "./ui/button";

export function Logo() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Layers3 size={23} />
      </span>
      <span>
        Workspace<span className="brand-os">OS</span>
      </span>
    </div>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className={`badge badge-${value}`}>
      <span />
      {value?.replaceAll("-", " ")}
    </span>
  );
}
export function Avatar({
  name,
  index = 0,
  small = false,
}: {
  name: string;
  index?: number;
  small?: boolean;
}) {
  return (
    <span
      className={`avatar avatar-${index % 5} ${small ? "avatar-sm" : ""}`}
      title={name}
    >
      {initials(name)}
    </span>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <FolderKanban size={32} />
      <h3>{title}</h3>
      <p>{description || "New records will appear here."}</p>
      {children}
    </div>
  );
}
export function Loading() {
  return (
    <div className="skeleton-wrap" aria-label="Loading workspace">
      <div className="skeleton skeleton-title" />
      <div className="stats-grid">
        {[1, 2, 3, 4].map((i) => (
          <div className="skeleton skeleton-card" key={i} />
        ))}
      </div>
      <div className="skeleton skeleton-chart" />
    </div>
  );
}
export function QueryError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <div className="error-state" role="alert">
      <ShieldX size={30} />
      <h3>We couldn’t load this view</h3>
      <p>{error.message}</p>
      <Button variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}
export function Pagination({
  data,
  onChange,
}: {
  data: any;
  onChange: (p: number) => void;
}) {
  return (
    <div className="pagination">
      <span>
        {data.total} records{" "}
        <span className="muted">
          · Page {data.page} of {data.pages}
        </span>
      </span>
      <div>
        <Button
          variant="outline"
          size="sm"
          disabled={data.page <= 1}
          onClick={() => onChange(data.page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={data.page >= data.pages}
          onClick={() => onChange(data.page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </Button>
      </div>
    </div>
  );
}
