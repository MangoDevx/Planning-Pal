"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, PlusCircle, Share2, LayoutDashboard, ChevronLeft, ChevronRight } from "lucide-react";

export default function SideRail() {
  const [collapsed, setCollapsed] = useState(false);
  const asideClasses = `hidden md:flex flex-col self-stretch dash-side rounded-2xl transition-[width] duration-200 ease-in-out ${collapsed ? "w-[90px] px-2" : "w-[260px] p-3"}`;
  const linkBase = `dash-btn ${collapsed ? "justify-center px-2" : ""}`;
  const toggleAlignment = collapsed ? "self-center" : "self-end";

  return (
    <aside className={asideClasses} aria-label="Primary navigation">
      <nav className="flex flex-1 flex-col gap-2">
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
      </nav>
      <button
        type="button"
        onClick={() => setCollapsed((value) => !value)}
        className={`mt-4 inline-flex items-center gap-2 ${toggleAlignment} rounded-xl bg-white/5 px-3 py-2 text-xs font-medium text-white/70 ring-1 ring-white/10 hover:text-white`}
        aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
        aria-expanded={!collapsed}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        {!collapsed && <span>Collapse</span>}
      </button>
    </aside>
  );
}
