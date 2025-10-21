"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, PlusCircle, Share2, LayoutDashboard, ChevronLeft, ChevronRight, Settings, LogOut } from "lucide-react";
import { logout } from "@/lib/api/auth";

type SideRailProps = {
  flush?: boolean;
};

export default function SideRail({ flush = false }: SideRailProps) {
  const [collapsed, setCollapsed] = useState(false);
  const baseWidth = collapsed ? "w-[88px]" : "w-[260px]";
  const basePadding = useMemo(() => {
    if (flush) {
      return collapsed ? "px-3 py-6" : "px-5 py-6";
    }
    return collapsed ? "px-2" : "p-3";
  }, [collapsed, flush]);
  const asideClasses = flush
    ? `hidden md:flex self-stretch flex-col ${baseWidth} ${basePadding} bg-white/10 text-white/85 border-r border-white/15 backdrop-blur transition-[width] duration-200 ease-in-out`
    : `hidden md:flex flex-col self-stretch dash-side rounded-2xl transition-[width] duration-200 ease-in-out ${baseWidth} ${basePadding}`;
  const linkBase = `dash-btn w-full ${collapsed ? "justify-center px-0" : ""}`;
  const navClasses = `flex flex-1 flex-col ${flush ? "gap-1.5" : "gap-2"}`;
  const handleLogout = useCallback(() => {
    logout();
  }, []);

  return (
    <aside className={asideClasses} aria-label="Primary navigation">
      <nav className={navClasses}>
        <Link href="/dashboard" className={linkBase} aria-label="Dashboard" title="Dashboard">
          <LayoutDashboard className={`h-4 w-4 ${collapsed ? "text-accent" : "text-sky-300"}`} />
          {!collapsed && <span>Dashboard</span>}
        </Link>
        <Link href="/calendars/list" className={linkBase} aria-label="Calendars" title="Calendars">
          <Calendar className={`h-4 w-4 ${collapsed ? "text-accent" : "text-emerald-300"}`} />
          {!collapsed && <span>Calendars</span>}
        </Link>
        <Link href="/calendars/builder" className={linkBase} aria-label="Create new calendar" title="Create new calendar">
          <PlusCircle className={`h-4 w-4 ${collapsed ? "text-accent" : "text-violet-300"}`} />
          {!collapsed && <span>New</span>}
        </Link>
        <Link href="/sessions" className={linkBase} aria-label="Sessions" title="Sessions">
          <Share2 className={`h-4 w-4 ${collapsed ? "text-accent" : "text-amber-300"}`} />
          {!collapsed && <span>Sessions</span>}
        </Link>
        <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
          <Link href="/account/details" className={linkBase} aria-label="Account settings" title="Settings">
            <Settings className={`h-4 w-4 ${collapsed ? "text-accent" : "text-indigo-300"}`} />
            {!collapsed && <span>Settings</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`${linkBase} text-rose-200 hover:text-rose-100`}
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="h-4 w-4 text-rose-400" />
            {!collapsed && <span>Logout</span>}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className={linkBase}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </nav>
    </aside>
  );
}
