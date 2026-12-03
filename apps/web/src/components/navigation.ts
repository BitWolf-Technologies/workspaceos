import {
  Activity,
  CreditCard,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Users,
  ListTodo,
  Receipt,
  ChartNoAxesCombined,
} from "lucide-react";

export const nav = [
  { label: "Overview", key: "overview", icon: LayoutDashboard },
  { label: "Customers", key: "customers", icon: Users },
  { label: "Projects", key: "projects", icon: FolderKanban },
  { label: "Tasks", key: "tasks", icon: ListTodo },
  { label: "Team members", key: "team", icon: Users },
  { label: "Documents", key: "documents", icon: FileText },
  { label: "Invoices", key: "invoices", icon: Receipt },
  { label: "Reports", key: "reports", icon: ChartNoAxesCombined },
];
export const tools = [
  { label: "Activity log", key: "activity", icon: Activity },
  { label: "Security lab", key: "security", icon: ShieldCheck },
  { label: "Subscription", key: "subscription", icon: CreditCard },
  { label: "Settings", key: "settings", icon: Settings2 },
];
export const labels: Record<string, string> = {
  overview: "Overview",
  customers: "Customers",
  projects: "Projects",
  tasks: "Tasks",
  team: "Team members",
  documents: "Documents",
  invoices: "Invoices",
  reports: "Reports",
  activity: "Activity log",
  security: "Security lab",
  subscription: "Subscription",
  settings: "Settings",
  platform: "Platform administration",
};
export const descriptions: Record<string, string> = {
  customers: "Build stronger relationships, one customer at a time.",
  projects: "From first idea to final delivery. Keep everything moving.",
  tasks: "A clear view of what needs to happen next.",
  team: "The people who make great work happen.",
  documents: "Your shared knowledge, securely in one place.",
  invoices: "Keep your billing organized and your cash flow clear.",
  reports: "The numbers behind your business, made clear.",
  activity: "A transparent history of your workspace.",
  security: "Explore the architecture that keeps every business independent.",
  subscription: "A plan that grows with your business.",
  settings: "Make this workspace your own.",
};
export const businessWrite = (role: string) =>
  ["owner", "manager"].includes(role);
export const taskWrite = (role: string) =>
  ["owner", "manager", "staff"].includes(role);
export const colors = [
  "var(--chart-primary)",
  "var(--chart-secondary)",
  "var(--chart-accent)",
  "var(--chart-fourth)",
];
