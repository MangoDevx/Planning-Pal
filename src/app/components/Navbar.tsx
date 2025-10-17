"use client";
import { useState } from "react";
import Image from "next/image";
import { ChevronRight, User2 } from "lucide-react";

export default function Navbar() {
  const [expanded, setExpanded] = useState(false);

  return (
    <header className="sticky top-[env(safe-area-inset-top)] z-50 pt-3 px-3 sm:px-4">
      <div className="relative w-full">
        {/* liquid bg */}
        <div
          aria-hidden
          className={[
            "absolute inset-0 border border-white/20 shadow-lg backdrop-blur-md bg-white",
            "transition-[clip-path] duration-700 ease-[cubic-bezier(.22,1,.36,1)]",
            expanded
              ? "[clip-path:inset(0_0_0_0_round_1rem)] sm:[clip-path:inset(0_0_0_0_round_1.5rem)]"
              : "[clip-path:inset(0_58%_0_0_round_9999px)] sm:[clip-path:inset(0_68%_0_0_round_9999px)]",
          ].join(" ")}
        />

        {/* foreground */}
        <nav className="relative z-10 flex w-full max-w-full items-center gap-2 rounded-2xl px-2.5 py-2 sm:w-fit sm:gap-3 sm:px-4 sm:py-3">
          {/* logo + title */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Image
              src="/assets/logo.svg"
              alt="Planning Pal"
              width={26}
              height={26}
              className="sm:h-9 sm:w-9"
              priority
            />
            <span className="truncate text-sm font-semibold tracking-tight text-slate-900 sm:text-xl max-w-[52vw]">
              Planning&nbsp;Pal
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:ml-1 sm:gap-2">
            {/* Account: icon-only on xs, text on sm+ */}
            <a
              href="#account"
              className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white/85 text-slate-800 hover:bg-white sm:h-auto sm:w-auto sm:px-3 sm:py-1.5 sm:text-sm sm:font-semibold"
            >
              <User2 className="h-4 w-4 sm:hidden" />
              <span className="hidden sm:inline">Account</span>
            </a>

            {/* Expand control, smaller on xs */}
            <button
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? "Collapse navbar" : "Expand navbar"}
              className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white/85 shadow hover:bg-white sm:h-9 sm:w-9"
            >
              <ChevronRight
                className={[
                  "h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-500 ease-out",
                  expanded ? "rotate-180" : "rotate-0",
                ].join(" ")}
              />
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}