"use client";

import Link from "next/link";
import Image from "next/image";
import { Settings, LayoutDashboard, LogOut } from "lucide-react";
import { useAuthUser } from "@/app/hooks/useAuthUser";
import { logout } from "@/lib/api";

export default function Navbar() {
  const user = useAuthUser(); // undefined=loading, null=signed out, {…}=in

  return (
    <header className="pt-4">
      <nav className="site-container flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/assets/logo.svg" alt="Planning Pal" width={28} height={28} />
          <span className="text-lg font-semibold text-header">Planning Pal</span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          {user && (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-header hover:opacity-90"
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          )}

          {user && (
            <Link
              href="/account/details"
              className="inline-flex items-center gap-1 rounded-full border border-foreground/20 bg-white px-3 py-1.5 text-sm font-semibold text-header hover:bg-accent/10"
              title="Account settings"
            >
              <Settings className="h-4 w-4" />
            </Link>
          )}

          {!user && (
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-full border border-foreground/20 bg-white px-3 py-1.5 text-sm font-semibold text-header hover:bg-accent/10"
              title="Account settings"
            >
              <span className="hidden sm:inline">Login / Register</span>
            </Link>
          )}

          {user && (
            <button
              onClick={() => logout()}
              className="inline-flex items-center gap-1 rounded-full border border-foreground/20 px-3 py-1.5 text-sm font-semibold text-header hover:bg-foreground/20"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}