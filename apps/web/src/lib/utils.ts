import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const workspaceColor = (slug: string) =>
  (
    ({ apex: "#BE123C", vertex: "#881337", nova: "#E11D48" }) as Record<
      string,
      string
    >
  )[slug] || "#BE123C";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
export const date = (value: string) =>
  value
    ? new Date(value).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
export const initials = (name: string) =>
  name
    ?.split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "WS";
