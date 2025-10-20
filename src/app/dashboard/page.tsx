"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Clock, Home, PlusCircle, Share2, Menu } from "lucide-react";
import Navbar from "@/app/components/Navbar";
import DashboardCard from "@/app/components/DashboardCard";
import DashboardCalendar from "@/app/components/DashboardCalendar";
import { useAuthUser } from "@/lib/hooks/useAuthUser";

/* --- small helper shown only on mobile --- */
function MobileTools() {
    const [open, setOpen] = useState(false);
    return (
        <div className="md:hidden sticky top-[76px] z-40 mx-auto w-[min(1500px,96%)]">
            <div className="glass glass-border rounded-xl px-3 py-2 flex items-center justify-between">
                <span className="text-sm font-semibold text-white/90">Tools</span>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls="tools-menu"
                    onClick={() => setOpen(v => !v)}
                    className="inline-flex items-center gap-2 rounded-lg px-2 py-1 ring-1 ring-white/15 bg-white/5 text-white/90"
                >
                    <Menu className="h-4 w-4" />
                    Menu
                </button>
            </div>

            {open && (
                <div
                    id="tools-menu"
                    className="mt-2 glass glass-border rounded-xl divide-y divide-white/10 overflow-hidden"
                >
                    <Link href="/" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5">
                        <Home className="h-4 w-4" /> Home
                    </Link>
                    <Link href="/calendars" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5">
                        <Calendar className="h-4 w-4" /> Calendars
                    </Link>
                    <Link href="/calendars/new" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5">
                        <PlusCircle className="h-4 w-4" /> New
                    </Link>
                    <Link href="/sessions" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5">
                        <Share2 className="h-4 w-4" /> Sessions
                    </Link>
                </div>
            )}
        </div>
    );
}

export default function Dashboard() {
    const user = useAuthUser();

    if (user === undefined) {
        return (
            <main className="landing-dark min-h-screen">
                <div className="pt-3"><Navbar /></div>
                <section className="site-container py-14">
                    <div className="mx-auto max-w-md glass glass-border rounded-2xl p-6">
                        <div className="h-6 w-32 animate-pulse rounded bg-white/15 mb-4" />
                        <div className="space-y-2">
                            <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
                            <div className="h-4 w-2/3 animate-pulse rounded bg-white/10" />
                            <div className="h-4 w-1/2 animate-pulse rounded bg-white/10" />
                        </div>
                    </div>
                </section>
            </main>
        );
    }

    if (!user) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return null;
    }

    return (
        <main className="landing-dark min-h-svh">
            <div className="pt-3"><Navbar /></div>
            <MobileTools />

            <section className="mx-auto w-[min(1500px,96%)] pt-4 pb-4">
                <div className="grid gap-6 md:grid-cols-[260px_1fr] items-stretch min-h-[calc(100svh-120px)]">
                    <aside className="hidden md:block self-stretch dash-side rounded-2xl p-3">
                        <nav className="grid gap-2">
                            <Link href="/" className="dash-btn"><Home />Home</Link>
                            <Link href="/calendars" className="dash-btn"><Calendar />Calendars</Link>
                            <Link href="/calendars/new" className="dash-btn"><PlusCircle />New</Link>
                            <Link href="/sessions" className="dash-btn"><Share2 />Sessions</Link>
                        </nav>
                    </aside>

                    <div className="grid grid-rows-[auto_1fr] gap-6 min-h-0">
                        <section className="hello-slim">
                            <div className="flex items-center gap-3">
                                <Image
                                    className="rounded-full ring-1 ring-white/20"
                                    src={user.avatarUrl}
                                    width={28}
                                    height={28}
                                    alt="avatar"
                                />
                                <div className="leading-tight">
                                    <div className="text-sm font-semibold text-subheader">Hi, {user.name}</div>
                                    <div className="text-xs text-white/70">Welcome back</div>
                                </div>
                            </div>
                            <Link
                                href="/calendars/new"
                                className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm glass glass-border hover:bg-white/10"
                            >
                                <PlusCircle className="icon" />
                                New calendar
                            </Link>
                        </section>

                        <div className="grid min-h-0 gap-6 grid-cols-1 md:grid-cols-3 md:grid-rows-[1fr_1fr]">
                            {/* Today — same as calendar’s “current week” */}
                            <DashboardCard
                                title="Today"
                                className="md:col-span-1 md:row-span-1 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--indigo">
                                        <span>Design review</span>
                                        <span className="pill-time"><Clock className="inline h-3 w-3 mr-1" />09:00 AM</span>
                                    </li>
                                    <li className="pill pill--emerald">
                                        <span>Standup</span><span className="pill-time">11:30 AM</span>
                                    </li>
                                </ul>
                            </DashboardCard>

                            {/* Calendar */}
                            <DashboardCard
                                title="Calendar"
                                className="md:col-span-2 md:row-span-1 card-float"
                                cardClass="glass glass-border text-white/90 flex flex-col min-h-0 h-full"
                                bodyClassName="min-h-0 flex-1 flex"
                            >
                                <div className="min-h-0 flex-1">
                                    <DashboardCalendar
                                        seed={[
                                            { dayIndex: 1, pos: "top", label: "Design review", tone: "indigo" },
                                            { dayIndex: 3 + 7, pos: "top", label: "Standup", tone: "emerald" },
                                            { dayIndex: 5 + 7, pos: "bottom", label: "Prototype", tone: "rose" },
                                            { dayIndex: 6 + 21, pos: "top", label: "Weekend jam", tone: "indigo" },
                                        ]}
                                    />
                                </div>
                            </DashboardCard>

                            {/* Notes */}
                            <DashboardCard
                                title="Notes"
                                className="md:col-span-1 md:row-span-1 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--blue">Call a creative agency</li>
                                    <li className="pill pill--green">Buy a book</li>
                                </ul>
                            </DashboardCard>

                            {/* Important — random event from calendar */}
                            <DashboardCard
                                title="Important events"
                                className="md:col-span-1 md:row-span-1 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--rose">Prototype<span className="pill-time">Fri 3:00 PM</span></li>
                                </ul>
                            </DashboardCard>

                            {/* Upcoming — consistent with calendar */}
                            <DashboardCard
                                title="Upcoming events"
                                className="md:col-span-1 md:row-span-1 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--indigo">Weekend jam<span className="pill-time">Sat 6:00 PM</span></li>
                                </ul>
                            </DashboardCard>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}