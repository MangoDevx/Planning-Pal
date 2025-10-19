"use client";

import Navbar from "@/app/components/Navbar";
import Image from "next/image";
import { useAuthUser } from "@/app/hooks/useAuthUser";
import { logout } from "@/lib/api";
import Link from "next/link";

export default function AccountDetails() {
    const user = useAuthUser();

    // loading
    if (user === undefined) {
        return (
            <main>
                <div className="pt-4 flex justify-center"><Navbar /></div>
                <section className="site-container py-14">
                    <div className="mx-auto max-w-md rounded-2xl border border-foreground/15 bg-white/80 p-6 shadow">
                        <div className="h-6 w-32 animate-pulse rounded bg-foreground/20 mb-4" />
                        <div className="space-y-2">
                            <div className="h-4 w-3/4 animate-pulse rounded bg-foreground/10" />
                            <div className="h-4 w-2/3 animate-pulse rounded bg-foreground/10" />
                            <div className="h-4 w-1/2 animate-pulse rounded bg-foreground/10" />
                        </div>
                    </div>
                </section>
            </main>
        );
    }

    // not signed in -> send to login
    if (!user) {
        if (typeof window !== "undefined")
            window.location.href = "/login";
        return null;
    }

    return (
        <main>
            <div className="site-container pt-4">
                <Navbar />
            </div>

            <section className="py-10">
                <div className="mx-auto max-w-2xl rounded-[28px] border border-foreground/15 bg-white/95 p-6 shadow">
                    <header className="flex items-center gap-4">
                        {user.avatarUrl ? (
                            <Image
                                src={user.avatarUrl}
                                alt={user.name ?? "avatar"}
                                width={56}
                                height={56}
                                className="rounded-full"
                            />
                        ) : (
                            <div className="h-14 w-14 rounded-full bg-surface/40" />
                        )}
                        <div>
                            <h1 className="text-xl font-bold text-header">Hi, {user.name ?? "N/A"}</h1>
                            <p className="text-sm text-foreground/70">Signed in with Google</p>
                        </div>
                    </header>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                            href="/"
                            className="rounded-full border border-foreground/20 bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent/10"
                        >
                            Back home
                        </Link>
                        <button
                            onClick={() => logout()}
                            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </section>
        </main>
    );
}
