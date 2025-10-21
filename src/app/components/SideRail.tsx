"use client";

import Link from "next/link";
import { Calendar, PlusCircle, Share2 } from "lucide-react";

export default function SideRail() {
  return (
    <aside className="hidden md:block self-stretch dash-side rounded-2xl p-3">
      <nav className="grid gap-2">
        <Link href="/calendars/list" className="dash-btn">
          <Calendar />
          Calendars
        </Link>
        <Link href="/calendars/builder" className="dash-btn">
          <PlusCircle />
          New
        </Link>
        <Link href="/sessions" className="dash-btn">
          <Share2 />
          Sessions
        </Link>
      </nav>
    </aside>
  );
}
