"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Cpu,
  Users,
  FileText,
  Truck,
  MapPin,
  Wrench,
  Package,
  ChevronRight,
  Zap,
  Menu,
  X,
  IndianRupee,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  ShieldCheck,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect, useSyncExternalStore, Fragment } from "react";
import type { SessionUser } from "@/lib/auth-shared";
import { logoutAction } from "@/app/login/actions";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  disabled?: boolean;
  locked?: boolean;
  adminOnly?: boolean;
  separatorAfter?: boolean;
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Generators",
    href: "/generators",
    icon: Cpu,
  },
  {
    label: "Customers",
    href: "/customers",
    icon: Users,
  },
  {
    label: "Rental Orders",
    href: "/rentals",
    icon: FileText,
  },
  {
    label: "Site Monitoring",
    href: "/monitoring",
    icon: MapPin,
    separatorAfter: true,
  },
  {
    label: "Transport",
    href: "/transport",
    icon: Truck,
    adminOnly: true,
  },
  {
    label: "Maintenance",
    href: "/maintenance",
    icon: Wrench,
    adminOnly: true,
  },
  {
    label: "Inventory",
    href: "/inventory",
    icon: Package,
    adminOnly: true,
  },
  {
    label: "Finance",
    href: "/finance",
    icon: IndianRupee,
    adminOnly: true,
  },
];

const SIDEBAR_STORAGE_KEY = "ptp-sidebar-collapsed";
const SIDEBAR_COLLAPSE_EVENT = "ptp-sidebar-collapsed-change";
let memoryCollapsed = true;

function subscribeCollapsed(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_COLLAPSE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_COLLAPSE_EVENT, callback);
  };
}

function getCollapsedSnapshot() {
  try {
    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored !== null) return stored === "true";
  } catch {
    // Fall back to in-memory state when localStorage is unavailable
  }
  return memoryCollapsed;
}

function getServerCollapsedSnapshot() {
  return true;
}

interface SidebarProps {
  user: SessionUser | null;
  showFinance?: boolean;
}

export function Sidebar({ user, showFinance = true }: SidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [tooltip, setTooltip] = useState<{ label: string; top: number } | null>(
    null
  );

  const isCollapsed = useSyncExternalStore(
    subscribeCollapsed,
    getCollapsedSnapshot,
    getServerCollapsedSnapshot
  );

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsOpen(false);
  }

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!user || pathname === "/login") {
    return null;
  }

  const isAdmin = user.role === "admin";
  const roleLabel = isAdmin ? "Admin" : "Manager";

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    memoryCollapsed = next;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    setTooltip(null);
    window.dispatchEvent(new Event(SIDEBAR_COLLAPSE_EVENT));
  };

  const showTooltip = (el: HTMLElement, label: string) => {
    const rect = el.getBoundingClientRect();
    setTooltip({ label, top: rect.top + rect.height / 2 });
  };

  const hideTooltip = () => setTooltip(null);

  const getTooltipHandlers = (
    enabled: boolean,
    label: string,
    focusable = true
  ) =>
    enabled
      ? {
          onMouseEnter: (e: React.MouseEvent<HTMLElement>) =>
            showTooltip(e.currentTarget, label),
          onMouseLeave: hideTooltip,
          ...(focusable
            ? {
                onFocus: (e: React.FocusEvent<HTMLElement>) =>
                  showTooltip(e.currentTarget, label),
                onBlur: hideTooltip,
                onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
                  if (e.key === "Escape") hideTooltip();
                },
              }
            : {}),
        }
      : {};

  const renderUserSection = (collapsed: boolean) => (
    <div
      className={cn(
        "border-t border-white/10 py-3 shrink-0 space-y-2",
        collapsed ? "px-3" : "px-4"
      )}
    >
      {collapsed ? (
        <div
          className="flex items-center justify-center py-1"
          {...getTooltipHandlers(true, `${user.name} (${roleLabel})`, false)}
        >
          <div
            className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold border",
              isAdmin
                ? "bg-amber-400 text-slate-950 border-amber-300"
                : "bg-white/15 text-white border-white/20"
            )}
          >
            {isAdmin ? (
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Briefcase className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="sr-only">
              {user.name} ({roleLabel})
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-white/10 px-3 py-2.5 flex items-center gap-3">
          <div
            className={cn(
              "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
              isAdmin
                ? "bg-amber-400 text-slate-950"
                : "bg-sky-400/20 text-sky-200 border border-sky-300/30"
            )}
          >
            {isAdmin ? (
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Briefcase className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-white truncate">
                {user.name}
              </span>
              <span
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded",
                  isAdmin
                    ? "bg-amber-400/20 text-amber-300"
                    : "bg-sky-400/20 text-sky-200"
                )}
              >
                {roleLabel}
              </span>
            </div>
            <div className="text-[11px] text-blue-200/75 truncate">
              {user.email}
            </div>
          </div>
        </div>
      )}

      <form action={logoutAction}>
        <button
          type="submit"
          aria-label="Sign out"
          {...getTooltipHandlers(collapsed, "Sign out")}
          className={cn(
            "w-full flex items-center py-2.5 rounded-xl text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400",
            collapsed ? "justify-center px-0" : "gap-3 px-4"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
          {collapsed ? (
            <span className="sr-only">Sign out</span>
          ) : (
            <span>Sign out</span>
          )}
        </button>
      </form>
    </div>
  );

  const renderNavContent = (collapsed: boolean) => (
    <>
      {/* Brand Header */}
      <div
        className={cn(
          "flex items-center border-b border-white/10 shrink-0 py-5",
          collapsed ? "justify-center px-3" : "gap-3 px-6"
        )}
      >
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-amber-400 text-slate-950 shadow-sm shrink-0">
          <Zap
            className="w-5 h-5 fill-slate-950 stroke-slate-950"
            aria-hidden="true"
          />
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-base tracking-tight text-white leading-tight truncate">
              PTP Connect
            </span>
            <span className="text-xs text-blue-200/80 font-normal truncate">
              Power To Power
            </span>
          </div>
        )}
        {/* Close button — mobile only */}
        {!collapsed && (
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="ml-auto lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Primary"
        onScroll={collapsed ? hideTooltip : undefined}
        className={cn(
          "flex-1 py-4 space-y-1.5 overflow-y-auto overscroll-contain",
          collapsed ? "px-3" : "px-4"
        )}
      >
        {navItems
          .filter((item) => showFinance || item.href !== "/finance")
          .map((item) => {
          const Icon = item.icon;
          const isRoleRestricted = Boolean(item.adminOnly && !isAdmin);
          const isDisabled = Boolean(item.disabled || isRoleRestricted);
          const isLocked = Boolean(item.locked || isRoleRestricted);

          const isActive =
            item.href === "/"
              ? pathname === "/"
              : item.href === "/transport"
              ? pathname.startsWith("/transport") ||
                pathname.startsWith("/returns") ||
                pathname.startsWith("/dispatch")
              : !isDisabled && pathname.startsWith(item.href);

          if (isDisabled) {
            const disabledHint = isRoleRestricted
              ? `${item.label} (Admin only)`
              : isLocked
              ? `${item.label} (Locked)`
              : item.badge
              ? `${item.label} (${item.badge})`
              : item.label;

            return (
              <Fragment key={item.label}>
                <div
                  className={cn(
                    "group flex items-center py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-white/30 transition-colors select-none cursor-not-allowed",
                    collapsed ? "justify-center px-0" : "gap-3 px-4"
                  )}
                  title={
                    collapsed
                      ? undefined
                      : isRoleRestricted
                      ? "Admin only"
                      : isLocked
                      ? "Locked"
                      : item.badge || "Disabled"
                  }
                  {...getTooltipHandlers(collapsed, disabledHint, false)}
                >
                  <Icon
                    className="w-5 h-5 shrink-0 text-white/50 group-hover:text-white/30 transition-colors"
                    aria-hidden="true"
                  />
                  {collapsed ? (
                    <span className="sr-only">{disabledHint}</span>
                  ) : (
                    <>
                      <span className="transition-colors">{item.label}</span>
                      {isLocked && (
                        <Lock
                          className="w-4 h-4 ml-auto text-white/40 group-hover:text-white/25 shrink-0 transition-colors"
                          aria-hidden="true"
                        />
                      )}
                      {item.badge && (
                        <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 tracking-wider">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </div>
                {item.separatorAfter && (
                  <div className={cn("pt-2 pb-1.5", collapsed ? "px-1" : "px-2")}>
                    <div className="border-t border-white/10" />
                  </div>
                )}
              </Fragment>
            );
          }

          return (
            <Fragment key={item.href}>
              <Link
                href={item.href}
                prefetch={true}
                aria-current={isActive ? "page" : undefined}
                {...getTooltipHandlers(collapsed, item.label)}
                className={cn(
                  "flex items-center py-2.5 rounded-xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400",
                  collapsed ? "justify-center px-0" : "gap-3 px-4",
                  isActive
                    ? "bg-white text-[#083a60] shadow-sm font-semibold"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                )}
              >
                <Icon
                  className={cn(
                    "w-5 h-5 shrink-0",
                    isActive ? "text-[#083a60]" : "text-white/90"
                  )}
                  aria-hidden="true"
                />
                {collapsed ? (
                  <span className="sr-only">{item.label}</span>
                ) : (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <ChevronRight
                        className="w-4 h-4 ml-auto text-[#083a60] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {item.badge && (
                      <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 tracking-wider">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
              {item.separatorAfter && (
                <div className={cn("pt-2 pb-1.5", collapsed ? "px-1" : "px-2")}>
                  <div className="border-t border-white/10" />
                </div>
              )}
            </Fragment>
          );
        })}
      </nav>
    </>
  );

  return (
    <>
      {/* ── Mobile top bar (hidden on lg+) ── */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-3 px-4 py-3 bg-[#083a60] text-white shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-400 text-slate-950 shrink-0">
              <Zap
                className="w-3.5 h-3.5 fill-slate-950 stroke-slate-950"
                aria-hidden="true"
              />
            </div>
            <span className="font-bold text-sm tracking-tight">PTP Connect</span>
          </div>
        </div>

        <span
          className={cn(
            "text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md",
            isAdmin
              ? "bg-amber-400/20 text-amber-300"
              : "bg-sky-400/20 text-sky-200"
          )}
        >
          {roleLabel}
        </span>
      </header>

      {/* ── Desktop sidebar (hidden below lg) ── */}
      <aside
        className={cn(
          "hidden lg:flex sticky top-0 h-screen shrink-0 bg-[#083a60] text-white flex-col transition-[width] duration-200 ease-in-out motion-reduce:transition-none",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        {renderNavContent(isCollapsed)}
        {renderUserSection(isCollapsed)}

        <div
          className={cn(
            "border-t border-white/10 py-3 shrink-0",
            isCollapsed ? "px-3" : "px-4"
          )}
        >
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={isCollapsed ? "Expand sidebar" : "Minimize sidebar"}
            aria-expanded={!isCollapsed}
            {...getTooltipHandlers(isCollapsed, "Expand sidebar")}
            className={cn(
              "w-full flex items-center py-2.5 rounded-xl text-sm font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400",
              isCollapsed ? "justify-center px-0" : "gap-3 px-4"
            )}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose
                  className="w-5 h-5 shrink-0"
                  aria-hidden="true"
                />
                <span>Minimize</span>
              </>
            )}
          </button>
        </div>

        {isCollapsed && tooltip && (
          <div
            aria-hidden="true"
            style={{ top: tooltip.top }}
            className="hidden lg:block fixed left-[88px] -translate-y-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg border border-white/10 whitespace-nowrap pointer-events-none"
          >
            {tooltip.label}
          </div>
        )}
      </aside>

      {/* ── Mobile drawer backdrop ── */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── Mobile drawer panel ── */}
      <aside
        className={cn(
          "lg:hidden fixed top-0 left-0 bottom-0 z-50 w-72 bg-[#083a60] text-white flex flex-col transition-transform duration-300 ease-in-out motion-reduce:transition-none",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {renderNavContent(false)}
        {renderUserSection(false)}
      </aside>
    </>
  );
}
