import type { Section } from "@/lib/admin/types";
import type { IconName } from "./icon";

/** Sidebar entries, grouped. `area` decides who sees it: a section key, "admin" (super admin only) or null (everyone). */
export const dashNav: { href: string; label: string; icon: IconName; area: Section | "admin" | null; group: string }[] = [
  { href: "/dashboard", label: "Overview", icon: "layout-grid", area: null, group: "Workspace" },
  { href: "/dashboard/tasks", label: "Tasks & calendar", icon: "calendar-days", area: null, group: "Workspace" },
  { href: "/dashboard/orders", label: "Orders", icon: "cart", area: "orders", group: "Commerce" },
  { href: "/dashboard/invoices", label: "Invoices & receipts", icon: "receipt-text", area: "orders", group: "Commerce" },
  { href: "/dashboard/products", label: "Products & stock", icon: "boxes", area: "products", group: "Commerce" },
  { href: "/dashboard/promotions", label: "Promotions", icon: "badge-percent", area: "promotions", group: "Marketing" },
  { href: "/dashboard/clients", label: "Clients & leads", icon: "users-round", area: "clients", group: "Marketing" },
  { href: "/dashboard/inbox", label: "Inbox & email", icon: "mail-check", area: "clients", group: "Marketing" },
  { href: "/dashboard/learning", label: "Learning Hub", icon: "file-text", area: "learning", group: "Marketing" },
  { href: "/dashboard/finance", label: "Finance & reports", icon: "wallet", area: "finance", group: "Finance" },
  { href: "/dashboard/calculator", label: "Calculator", icon: "circle-dollar-sign", area: "finance", group: "Finance" },
  { href: "/dashboard/team", label: "Team & access", icon: "user-round-cog", area: "admin", group: "Administration" },
  { href: "/dashboard/settings", label: "Settings", icon: "settings", area: null, group: "Administration" },
];
