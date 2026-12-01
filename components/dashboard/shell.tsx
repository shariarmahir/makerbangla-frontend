"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/lib/admin/auth-actions";
import type { Section, User } from "@/lib/admin/types";
import { cn } from "@/lib/utils";
import { Chat } from "./chat";
import { Icon } from "./icon";
import { Toaster } from "./kit";
import { dashNav } from "./nav";
import { Avatar } from "./ui";

export type Alert = { text: string; href: string; tone: "warn" | "info" };

const KEY = "mb-dash-collapsed";
const allowed = (user: User, area: Section | "admin" | null) => area === null || user.role === "admin" || (area !== "admin" && user.access.includes(area));
const control = "grid size-9 shrink-0 place-items-center rounded-lg text-tile-navy transition-colors hover:bg-soft";
const menuItem = "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-ink outline-none data-highlighted:bg-soft";

export function Shell({ user, alerts, badges, children }: { user: User; alerts: Alert[]; badges: Record<string, number>; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerPath, setDrawerPath] = useState<string | null>(null);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved preference is available after hydration
      setCollapsed(localStorage.getItem(KEY) === "1");
    } catch {}

    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeDrawer = (event: MediaQueryListEvent) => { if (event.matches) setDrawerPath(null); };
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const editing = document.activeElement?.matches("input, textarea, select, [contenteditable=true]");
      if (!document.hidden && !editing && !document.querySelector('[role="dialog"]')) router.refresh();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [router]);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(KEY, next ? "1" : "0"); } catch {}
  }

  const items = dashNav.filter((item) => allowed(user, item.area));
  const currentItem = items.find(({ href }) => path === href || (href !== "/dashboard" && path.startsWith(`${href}/`)));
  const workspaceLabel = user.role === "admin" ? "Owner workspace" : "Team workspace";

  function navigation(compact: boolean, onNavigate?: () => void) {
    return (
      <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto px-3 pb-5" data-lenis-prevent>
        {items.map(({ href, label, icon, group }, index) => {
          const current = currentItem?.href === href;
          const badge = badges[href] ?? 0;
          const startsGroup = group !== items[index - 1]?.group;
          return (
            <div key={href}>
              {startsGroup && (compact ? (index > 0 && <div aria-hidden className="mx-auto my-2 h-px w-7 bg-white/20" />) : (
                <p className={cn("px-3 pb-1.5 text-[10px] font-semibold tracking-[0.1em] text-white/65 uppercase", index > 0 && "mt-5")}>{group}</p>
              ))}
              <Link href={href} onNavigate={onNavigate} title={compact ? label : undefined} aria-label={compact ? label : undefined} aria-current={current ? "page" : undefined}
                className={cn("relative my-0.5 flex min-h-10 items-center gap-2.5 rounded-lg border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tile-yellow", compact && "justify-center px-0", current ? "border-white/15 bg-white/12 font-semibold text-white" : "border-transparent text-white/85 hover:bg-white/8 hover:text-white")}>
                {current && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-tile-yellow" />}
                <Icon name={icon} className={cn("size-4", current ? "text-tile-yellow" : "text-white/70")} />
                {!compact && <span className="truncate">{label}</span>}
                {badge > 0 && <span className={cn("rounded-full bg-tile-butter px-1.5 text-[10px] font-semibold leading-4 text-tile-navy tabular-nums", compact ? "absolute top-0 right-0" : "ml-auto")}>{badge > 99 ? "99+" : badge}</span>}
              </Link>
            </div>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex min-h-dvh bg-soft">
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col bg-tile-navy lg:flex", collapsed ? "w-[72px]" : "w-[234px] xl:w-[248px]")}>
        <div className={cn("mb-2 flex shrink-0 items-center gap-2", collapsed ? "flex-col px-2 py-3" : "justify-between px-4 py-4")}>
          <Link href="/" aria-label="MakerBangla home" className="min-w-0">
            {collapsed ? <Image src="/brand/mark.png" alt="" width={256} height={256} className="size-8" /> : <Image src="/brand/logo.png" alt="MakerBangla" width={416} height={144} sizes="104px" className="h-9 w-auto" />}
          </Link>
          <button type="button" onClick={toggleSidebar} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} aria-expanded={!collapsed} className="grid size-9 place-items-center rounded-lg text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-tile-yellow">
            <Icon name={collapsed ? "panel-left-open" : "panel-left-close"} className="size-4" />
          </button>
        </div>
        {navigation(collapsed)}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-line bg-white">
          <div className="mx-auto flex min-h-14 max-w-[100rem] items-center gap-2 px-4 sm:gap-3 sm:px-6 xl:px-8">
            <Dialog.Root open={drawerPath === path} onOpenChange={(open) => setDrawerPath(open ? path : null)}>
              <Dialog.Trigger aria-label="Open dashboard navigation" className={cn(control, "lg:hidden")}>
                <Icon name="panel-left-open" className="size-5" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-tile-midnight/35" />
                <Dialog.Popup className="fixed inset-y-0 left-0 z-[51] flex w-[min(18rem,90vw)] flex-col bg-tile-navy shadow-xl">
                  <Dialog.Title className="sr-only">Dashboard navigation</Dialog.Title>
                  <div className="flex shrink-0 items-center justify-between px-4 py-3">
                    <Image src="/brand/logo.png" alt="MakerBangla" width={416} height={144} sizes="104px" className="h-9 w-auto" />
                    <Dialog.Close aria-label="Close navigation" className="grid size-9 place-items-center rounded-lg text-white/85 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-tile-yellow"><X aria-hidden className="size-5" /></Dialog.Close>
                  </div>
                  {navigation(false, () => setDrawerPath(null))}
                </Dialog.Popup>
              </Dialog.Portal>
            </Dialog.Root>
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">
              <span className="font-medium text-subtle">{workspaceLabel}</span>
              {currentItem && currentItem.href !== "/dashboard" && <span className="hidden sm:inline"><span aria-hidden className="mx-2 text-subtle">/</span>{currentItem.label}</span>}
            </p>
            <Link href="/" className="hidden min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-tile-navy hover:bg-soft md:inline-flex">
              View store<Icon name="square-arrow-right" className="size-4" />
            </Link>
            <Alerts alerts={alerts} />
            <Menu.Root>
              <Menu.Trigger aria-label={`Account menu for ${user.name}`} className="flex shrink-0 items-center gap-2 rounded-lg p-1 hover:bg-soft sm:pr-2">
                <Avatar name={user.name} photo={user.photo} size={30} />
                <span className="hidden text-left sm:block">
                  <span className="block max-w-36 truncate text-sm font-semibold leading-tight text-ink">{user.name}</span>
                  <span className="block max-w-36 truncate text-xs leading-tight text-subtle">{user.role === "admin" ? "Super admin" : user.title}</span>
                </span>
                <Icon name="chevron-down" className="hidden size-3.5 text-subtle sm:block" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner sideOffset={8} align="end" className="z-50">
                  <Menu.Popup className="w-52 rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-line">
                    <p className="border-b border-line px-3 py-2 text-xs font-semibold text-subtle">{user.role === "admin" ? "Superadmin access" : allowed(user, "taskAssignment") ? "Task assignment enabled" : "Employee access"}</p>
                    <Menu.Item render={<Link href="/dashboard/settings" />} className={menuItem}><Icon name="settings" className="size-4" /> Profile settings</Menu.Item>
                    <Menu.Item render={<Link href="/" />} className={menuItem}><Icon name="square-arrow-right" className="size-4" /> View store</Menu.Item>
                    <Menu.Item onClick={() => signOut()} className={cn(menuItem, "text-sale")}><Icon name="logout" className="size-4" /> Sign out</Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          </div>
        </header>

        <main id="main" className="mx-auto w-full min-w-0 max-w-[100rem] flex-1 px-4 py-5 sm:px-6 sm:py-6 xl:px-8">{children}</main>
      </div>

      {allowed(user, "chat") && <Chat me={user.id} />}
      <Toaster />
    </div>
  );
}

function Alerts({ alerts }: { alerts: Alert[] }) {
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={`Notifications (${alerts.length})`} className={cn(control, "relative")}>
        <Icon name="bell" className="size-4.5" />
        {alerts.length > 0 && <span className="absolute top-0 right-0 min-w-4 rounded-full bg-tile-butter px-1 text-center text-[10px] font-semibold leading-4 text-tile-navy tabular-nums">{alerts.length}</span>}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="max-h-[60dvh] w-[min(19rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-line">
            <p className="border-b border-line px-3 py-2 text-sm font-semibold text-ink">Notifications</p>
            {alerts.length === 0 && <p className="px-3 py-4 text-sm text-subtle">No new notifications.</p>}
            {alerts.map((alert) => (
              <Menu.Item key={`${alert.href}:${alert.text}`} render={<Link href={alert.href} />} className={cn(menuItem, "items-start")}>
                <span aria-hidden className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", alert.tone === "warn" ? "bg-sale" : "bg-brand")} />
                {alert.text}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
