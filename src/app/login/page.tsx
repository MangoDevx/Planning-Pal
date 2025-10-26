"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Navbar from "../components/Navbar";
import { beginLogin } from "@/lib/api/auth";

function LoginPageContent() {
  const sp = useSearchParams();
  const token = sp.get("shareToken");
  const returnUrl = token
    ? `/api/calendars/shares/accept/after-login?token=${encodeURIComponent(token)}`
    : "/dashboard";
  return (
    <main className="min-h-svh">
      <div className="site-container">
        <Navbar />
      </div>
      <section className="relative mx-auto max-w-[880px] px-6">
        <div className="mx-auto mt-16 mb-6 w-full max-w-md rounded-3xl border border-white/12 bg-white/10 backdrop-blur-md shadow-xl p-7">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-accent/20 ring-1 ring-accent/40">
              <Image src="/assets/logo.svg" alt="Planning Pal" width={28} height={28} />
            </div>
            <h1 className="text-2xl font-bold text-[var(--color-subheader)]">Welcome</h1>
            <p className="mt-1 text-sm text-white/70">Sign in to continue</p>
          </div>
          <button
            type="button"
            onClick={() => beginLogin(returnUrl)}
            className="group flex w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-white/90 px-4 py-3 text-sm font-semibold text-[var(--color-header)] hover:bg-white"
          >
            <Image src="/assets/google-icon.svg" alt="Google" width={20} height={20} />
            <span>Sign in with Google</span>
          </button>
          <div className="mt-5 flex items-center justify-between text-xs text-white/70">
            <span>Google SSO only</span>
            <Link href="/" className="text-accent hover:opacity-90">Back home</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-white/70">Loading…</div>}>
      <LoginPageContent />
    </Suspense>
  );
}
