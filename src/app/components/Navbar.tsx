"use client";

import Link from "next/link";
import Image from "next/image";
import { useAuthUser } from "@/app/hooks/useAuthUser"; // your hook name
import { Settings, LayoutGrid } from "lucide-react";

export default function Navbar() {
  const user = useAuthUser(); // undefined=loading, null=signed out, object=signed in

  return (
    <header className="nav-modern">
      <div className="shell">
        <div className="bar">
          <Link href="/" className="brand">
            <Image src="/assets/logo.svg" alt="Planning Pal" width={28} height={28} />
            <span>Planning&nbsp;Pal</span>
          </Link>

          <nav className="rail">
            <Link href="/" data-active="true">Home</Link>
            <Link href="/#features">Features</Link>
            <Link href="/#tech">Tech</Link>
          </nav>

          <div className="actions">
            {user && (
              <Link href="/dashboard" className="btn inline-flex items-center gap-1">
                <LayoutGrid className="h-4 w-4" /> Dashboard
              </Link>
            )}
            <Link
              href={user ? "/account/details" : "/login"}
              className={user ? "btn" : "cta"}
              aria-label="Account"
            >
              {user ? <span className="inline-flex items-center gap-1"><Settings className="h-4 w-4" /> Account</span> : "Sign in"}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}