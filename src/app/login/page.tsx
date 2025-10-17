"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";
import { Mail, Lock, LogIn, UserPlus, KeyRound } from "lucide-react";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");

  return (
    <main>
      <div className="pt-4 flex justify-center">
        <Navbar />
      </div>
      {/* Page content */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="min-h-[calc(100vh-88px)] grid place-items-center py-8">
          <div className="w-full max-w-md rounded-[28px] border border-indigo-300/40 bg-white/95 shadow-2xl backdrop-blur p-6 sm:p-7">
            {/* Header */}
            <div className="mb-5 text-center">
              <h1 className="text-2xl font-bold text-slate-900">Welcome</h1>
              <p className="mt-1 text-sm text-slate-500">
                {mode === "login" ? "Sign in to continue" : "Create an account"}
              </p>
            </div>

            {/* Tabs */}
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setMode("login")}
                className={`w-full rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-slate-900 shadow"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Login
              </button>
              <button
                onClick={() => setMode("register")}
                className={`w-full rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-slate-900 shadow"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Register
              </button>
            </div>

            {/* Form */}
            <form className="space-y-3 login-page">
              {mode === "register" && (
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Full name"
                    className="w-full rounded-xl border border-slate-200 bg-white px-9 py-2.5 text-sm outline-none ring-indigo-200 transition focus:ring text-black"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  placeholder="Email"
                  className="w-full rounded-xl border border-slate-200 bg-white px-9 py-2.5 text-sm outline-none ring-indigo-200 transition focus:ring text-black"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  placeholder="Password"
                  className="w-full rounded-xl border border-slate-200 bg-white px-9 py-2.5 text-sm outline-none ring-indigo-200 transition focus:ring text-black"
                />
              </div>

              {/* Primary Action */}
              <button
                type="button"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:opacity-95"
              >
                {mode === "login" ? (
                  <LogIn className="h-4 w-4" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                {mode === "login" ? "Login" : "Create account"}
              </button>

              {/* OAuth */}
              <button
                type="button"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span className="inline-block h-4 w-4 rounded-[2px] bg-[conic-gradient(from_45deg,#4285F4_0_25%,#34A853_25%_50%,#FBBC05_50%_75%,#EA4335_75%_100%)]" />
                Continue with Google
              </button>

              {/* Footer */}
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Forgot password
                </button>
                <Link
                  href="/"
                  className="text-indigo-600 hover:text-indigo-700"
                >
                  Back home
                </Link>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
