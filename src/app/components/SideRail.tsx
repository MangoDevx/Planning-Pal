"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Calendar, PlusCircle, Share2, LayoutDashboard, ChevronLeft, ChevronRight, Settings, LogOut } from "lucide-react";
import { logout } from "@/lib/api/auth";

export default function SideRail() {
  const [collapsed, setCollapsed] = useState(false);
  const asideClasses = `hidden md:flex flex-col self-stretch dash-side rounded-2xl transition-[width] duration-200 ease-in-out ${collapsed ? "w-[90px] px-2" : "w-[260px] p-3"}`;
  const linkBase = `dash-btn ${collapsed ? "justify-center px-2" : ""}`;
  const handleLogout = useCallback(() => {
    logout();
  }, []);

  return (
    <aside className={asideClasses} aria-label="Primary navigation">
      <nav className="flex flex-col gap-2">
        <Link href="/dashboard" className={linkBase} aria-label="Dashboard" title="Dashboard">
          <LayoutDashboard className="h-4 w-4" />
          {!collapsed && <span>Dashboard</span>}
        </Link>
        <Link href="/calendars/list" className={linkBase} aria-label="Calendars" title="Calendars">
          <Calendar className="h-4 w-4" />
          {!collapsed && <span>Calendars</span>}
        </Link>
        <Link href="/calendars/builder" className={linkBase} aria-label="Create new calendar" title="Create new calendar">
          <PlusCircle className="h-4 w-4" />
          {!collapsed && <span>New</span>}
        </Link>
        <Link href="/sessions" className={linkBase} aria-label="Sessions" title="Sessions">
          <Share2 className="h-4 w-4" />
          {!collapsed && <span>Sessions</span>}
        </Link>
        <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
          <Link href="/account/details" className={linkBase} aria-label="Account settings" title="Settings">
            <Settings className="h-4 w-4" />
            {!collapsed && <span>Settings</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={linkBase}
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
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
