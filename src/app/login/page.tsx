"use client";

import Link from "next/link";
import Navbar from "../components/Navbar";
import Image from "next/image";
import { beginLogin } from "../../lib/api";

export default function LoginPage() {
  return (
    <main>
      <div className="pt-4 flex justify-center">
        <Navbar />
      </div>

      <section className="site-container">
        <div className="min-h-[calc(100vh-30vh)] grid place-items-center py-8">
          <div className="w-full max-w-md rounded-[28px] border border-accent/30 bg-white/95 shadow-2xl backdrop-blur p-6 sm:p-7">
            <div className="mb-5 text-center">
              <h1 className="text-2xl font-bold text-header">Welcome</h1>
              <p className="mt-1 text-sm text-foreground/70">Sign in to continue</p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-foreground/20 bg-accent px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-accent/10"
                onClick={() => beginLogin("/account/details")}
              >
                <Image
                  src="/assets/google-icon.svg"
                  alt="Planning Pal"
                  width={26}
                  height={26}
                />
                Sign in with Google
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-foreground/60">Google SSO only</span>
              <Link href="/" className="text-accent hover:opacity-90">
                Back home
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}