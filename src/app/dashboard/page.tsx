"use client";

import { LogOut, Home, CalendarDays, PlusSquare, Share2 } from "lucide-react";
import Link from "next/link";
import DashboardCard from "@/app/components/DashboardCard";
import { logout } from "@/lib/api";
import { useAuthUser } from "@/app/hooks/useAuthUser";
import Navbar from "@/app/components/Navbar";

export default function DashboardPage() {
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
        <main className="site-container-wide py-6 min-h-screen">
            <div className="grid grid-cols-12 gap-5 lg:gap-6 auto-rows-[minmax(220px,auto)] lg:auto-rows-[minmax(260px,auto)]">

                {/* Sidebar */}
                <aside className="col-span-12 md:col-span-3 xl:col-span-2">
                    <div className="sticky top-6 h-[calc(100vh-3rem)] rounded-2xl border border-foreground/15 bg-white p-4 shadow flex flex-col">
                        <h2 className="mb-3 text-sm font-semibold text-header">My Panel</h2>
                        <nav className="space-y-1.5 text-sm">
                            <Link href="/" className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-accent/10">
                                <Home className="h-4 w-4" /> Home
                            </Link>
                            <Link href="/calendars" className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-accent/10">
                                <CalendarDays className="h-4 w-4" /> Calendars
                            </Link>
                            <Link href="/calendars/new" className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-accent/10">
                                <PlusSquare className="h-4 w-4" /> New calendar
                            </Link>
                            <Link href="/sessions" className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-accent/10">
                                <Share2 className="h-4 w-4" /> Session codes
                            </Link>
                        </nav>

                        <div className="mt-auto pt-4">
                            <form action="/api/auth/logout" method="post">
                                <button className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent/20 px-3 py-2 text-sm font-medium hover:bg-accent/30" onClick={() => logout()}>
                                    <LogOut className="h-4 w-4" /> Logout
                                </button>
                            </form>
                        </div>
                    </div>
                </aside>

                {/* Main content */}
                <section className="col-span-12 md:col-span-9 xl:col-span-10 grid grid-cols-12 gap-5 lg:gap-6 auto-rows-[minmax(220px,auto)] lg:auto-rows-[minmax(260px,auto)]">

                    <DashboardCard className="col-span-12 h-24" dense>
                        <div className="flex h-full items-center gap-4">
                            <div className="h-12 w-12 rounded-full bg-foreground/15" />
                            <div>
                                <div className="text-lg font-semibold text-header">Hi, <span className="align-middle">{user.name}</span></div>
                                <div className="text-xs text-foreground/70">Welcome back</div>
                            </div>
                        </div>
                    </DashboardCard>

                    <DashboardCard title="Today" className="col-span-12 md:col-span-6 xl:col-span-4 h-full">
                        {/* placeholders */}
                        <ul className="space-y-2 text-sm">
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>Business meeting</span><span className="text-foreground/70">08:30 AM</span>
                            </li>
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>Shop for dinner</span><span className="text-foreground/70">11:00 AM</span>
                            </li>
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>TV: new episode</span><span className="text-foreground/70">10:30 PM</span>
                            </li>
                        </ul>
                    </DashboardCard>

                    <DashboardCard title="Calendar" className="col-span-12 md:col-span-6 xl:col-span-4 h-full">
                        <div className="grid h-full place-items-center rounded-xl border border-foreground/10 text-foreground/60">
                            Mini calendar (TBD)
                        </div>
                    </DashboardCard>

                    <DashboardCard title="Information" className="col-span-12 md:col-span-12 xl:col-span-4 h-full">
                        <ul className="divide-y divide-foreground/10 text-sm">
                            <li className="flex items-center justify-between py-2"><span>Active events</span><b>128</b></li>
                            <li className="flex items-center justify-between py-2"><span>Completed events</span><b>57</b></li>
                            <li className="flex items-center justify-between py-2"><span>Time to next event</span><b>3h 12m</b></li>
                            <li className="flex items-center justify-between py-2"><span>Important events</span><b>12</b></li>
                        </ul>
                    </DashboardCard>

                    <DashboardCard title="Notes" className="col-span-12 md:col-span-6 xl:col-span-4 h-full">
                        <ul className="space-y-2 text-sm">
                            <li className="rounded-lg border border-foreground/10 px-3 py-2">Call a creative agency</li>
                            <li className="rounded-lg border border-foreground/10 px-3 py-2">Buy a book</li>
                        </ul>
                    </DashboardCard>

                    <DashboardCard title="Important events" className="col-span-12 md:col-span-6 xl:col-span-4 h-full">
                        <ul className="space-y-2 text-sm">
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>Business meeting</span><span className="text-foreground/70">2:30 PM</span>
                            </li>
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>Release review</span><span className="text-foreground/70">09:00 AM</span>
                            </li>
                        </ul>
                    </DashboardCard>

                    <DashboardCard title="Upcoming events" className="col-span-12 md:col-span-12 xl:col-span-4 h-full">
                        <ul className="space-y-2 text-sm">
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>Standup</span><span className="text-foreground/70">Today 10:00 AM</span>
                            </li>
                            <li className="flex items-center justify-between rounded-lg border border-foreground/10 px-3 py-2">
                                <span>Prototype review</span><span className="text-foreground/70">Today 3:30 PM</span>
                            </li>
                        </ul>
                    </DashboardCard>
                </section>
            </div>
        </main>
    );
}
