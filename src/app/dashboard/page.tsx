"use client";

import Link from "next/link";
import Image from "next/image";
import { Calendar, Clock, Home, LogOut, PlusCircle, Settings, Share2 } from "lucide-react";
import Navbar from "@/app/components/Navbar";
import DashboardCard from "@/app/components/DashboardCard";
import InfoCard from "@/app/components/InfoCard";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import { logout } from "@/lib/api";
import CalendarSlide from "@/app/components/CalendarSlide";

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

            <section className="mx-auto w-[min(1500px,96%)] pt-4 pb-12">
                <div className="grid grid-cols-[260px_1fr] gap-6 min-h-[calc(100svh-120px)]">
                    {/* SIDE NAV */}
                    <aside className="dash-side">
                        <div className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-white/60">
                            My Panel
                        </div>
                        <nav className="grid gap-1.5">
                            <Link href="/" className="dash-btn"><Home className="icon" /> <span>Home</span></Link>
                            <Link href="/calendars" className="dash-btn"><Calendar className="icon" /> <span>Calendars</span></Link>
                            <Link href="/calendars/new" className="dash-btn"><PlusCircle className="icon" /> <span>New calendar</span></Link>
                            <Link href="/sessions" className="dash-btn"><Share2 className="icon" /> <span>Session codes</span></Link>
                            <Link href="/account/details" className="dash-btn"><Settings className="icon" /> <span>Settings</span></Link>
                        </nav>

                        <div className="mt-auto pt-3">
                            <button onClick={() => logout()} className="dash-btn text-[var(--color-accent)]">
                                <LogOut className="icon" /> <span>Logout</span>
                            </button>
                        </div>
                    </aside>

                    {/* MAIN COLUMN */}
                    <div className="grid grid-rows-[auto_1fr] gap-6">
                        {/* HELLO (slim) */}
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
                                    <div className="text-sm font-semibold text-[var(--color-subheader)]">Hi, {user.name}</div>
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

                        {/* GRID */}
                        <div className="grid grid-cols-12 gap-6">
                            <DashboardCard
                                title="Today"
                                className="col-span-5 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--green">
                                        <span>Business meeting</span>
                                        <span className="pill-time"><Clock className="inline h-3 w-3 mr-1" />08:30 AM</span>
                                    </li>
                                    <li className="pill pill--blue">
                                        <span>Shop for dinner</span><span className="pill-time">11:00 AM</span>
                                    </li>
                                    <li className="pill pill--rose">
                                        <span>TV: new episode</span><span className="pill-time">10:30 PM</span>
                                    </li>
                                </ul>
                            </DashboardCard>

                            <DashboardCard title="Calendar" className="col-span-4 card-float" cardClass="border-white/10 bg-white/6 text-white/90">
                                <div className="h-full">
                                    <CalendarSlide fluid />
                                </div>
                            </DashboardCard>

                            <InfoCard
                                className="col-span-3 card-float"
                                rows={[
                                    { label: "Active events", value: 128 },
                                    { label: "Completed events", value: 57 },
                                    { label: "Time to next event", value: "3h 12m" },
                                    { label: "Important events", value: 12 },
                                ]}
                            />

                            <DashboardCard
                                title="Notes"
                                className="col-span-5 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--blue">Call a creative agency</li>
                                    <li className="pill pill--green">Buy a book</li>
                                </ul>
                            </DashboardCard>

                            <DashboardCard
                                title="Important events"
                                className="col-span-4 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--green">Business meeting<span className="pill-time">2:30 PM</span></li>
                                    <li className="pill pill--blue">Release review<span className="pill-time">09:00 AM</span></li>
                                </ul>
                            </DashboardCard>

                            <DashboardCard
                                title="Upcoming events"
                                className="col-span-3 card-float"
                                cardClass="glass glass-border text-white/90"
                            >
                                <ul className="grid gap-2">
                                    <li className="pill pill--blue">Standup<span className="pill-time">Today 10:00 AM</span></li>
                                    <li className="pill pill--rose">Prototype review<span className="pill-time">Today 3:30 PM</span></li>
                                </ul>
                            </DashboardCard>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
