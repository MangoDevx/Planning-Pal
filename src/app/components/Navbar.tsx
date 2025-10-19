// app/components/Navbar.tsx
"use client";
import Image from "next/image";
import Link from "next/link";
import { useAuthUser } from "../hooks/useAuthUser";
import { beginLogin, logout } from "@/lib/api";

export default function Navbar() {
  const user = useAuthUser();

  return (
    <header className="pt-3 px-3 sm:px-4">
      <nav className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-lg">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/assets/logo.svg" alt="Planning Pal" width={28} height={28} />
          <span className="text-lg font-semibold text-header">Planning&nbsp;Pal</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-2">
            <Link
              href="/account/details"
              className="rounded-full border border-foreground/20 bg-white px-3 py-1.5 text-sm font-semibold text-foreground hover:bg-accent/10"
            >
              Account
            </Link>
            <button
              onClick={() => logout()}
              className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-black"
            >
              Logout
            </button>
          </div>
        ) : (
          <Link href="/login" className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-black">
            Login
          </Link>
        )}
      </nav>
    </header>
  );
}