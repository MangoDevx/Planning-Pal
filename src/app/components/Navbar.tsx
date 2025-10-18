"use client";
import Image from "next/image";
import { User2, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function Navbar() {
  return (
    <header className="pt-3 px-3 sm:px-4">
      <div className="relative mx-auto w-[min(92vw,440px)] sm:w-[min(92vw,640px)]">
        <nav className="flex w-full items-center gap-2 sm:gap-3 rounded-2xl border border-white/20 bg-white shadow-lg px-3 py-2 sm:px-5 sm:py-3 backdrop-blur-md">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3">
            <Image
              src="/assets/logo.svg"
              alt="Planning Pal"
              width={28}
              height={28}
              className="sm:h-9 sm:w-9"
            />
            <span className="text-sm sm:text-xl font-semibold tracking-tight text-slate-900">
              Planning&nbsp;Pal
            </span>
          </Link>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Account + Arrow */}
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-white transition"
            >
              <User2 className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">Account</span>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
