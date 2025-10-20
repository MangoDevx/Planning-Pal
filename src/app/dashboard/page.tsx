"use client";

import { useMemo, useState } from "react";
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
                    onClick={() => setOpen((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-lg px-2 py-1 ring-1 ring-white/15 bg-white/5 text-white/90"
                >
                    <Menu className="h-4 w-4" />
                    Menu
                </button>
            </div>

            {open && (
                <div id="tools-menu" className="mt-2 glass glass-border rounded-xl divide-y divide-white/10 overflow-hidden">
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

/* ---------- helpers for calendar <-> lists ---------- */
type Tone = "indigo" | "emerald" | "rose";
type CalEvent = { title: string; start: Date; tone: Tone };

const firstGridCellOfCurrentMonth = () => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const offset = monthStart.getDay(); // Sunday index
    const gridStart = new Date(monthStart);
    gridStart.setDate(monthStart.getDate() - offset);
    gridStart.setHours(0, 0, 0, 0);
    return gridStart;
};

/** Convert absolute dates to DashboardCalendar seed dayIndex (0..rows*7-1). */
const toSeed = (events: CalEvent[]) => {
    const gridStart = firstGridCellOfCurrentMonth();
    return events.map((e) => {
        const dayMid = new Date(e.start.getFullYear(), e.start.getMonth(), e.start.getDate());
        const days = Math.floor((+dayMid - +gridStart) / 86400000);
        const pos: "top" | "bottom" = e.tone === "rose" ? "bottom" : "top"; // <- fix typing
        return { dayIndex: days, label: e.title, pos, tone: e.tone };
    });
};

const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export default function Dashboard() {
    const user = useAuthUser();

    // ---- single source of truth for mock data ----
    const events: CalEvent[] = useMemo(() => {
        const now = new Date();
        const month = now.getMonth();
        const year = now.getFullYear();

        // Mon of week 1 (first row), Wed of week 2, Fri of week 2, Sat of week 4
        const gridStart = firstGridCellOfCurrentMonth();
        const monW1 = new Date(+gridStart); monW1.setDate(gridStart.getDate() + 1);
        const wedW2 = new Date(+gridStart); wedW2.setDate(gridStart.getDate() + 3 + 7);
        const friW2 = new Date(+gridStart); friW2.setDate(gridStart.getDate() + 5 + 7);
        const satW4 = new Date(+gridStart); satW4.setDate(gridStart.getDate() + 6 + 21);

        // clamp to this month for clarity (will still render if next/prev)
        const coerce = (d: Date) => new Date(year, month, d.getDate());

        return [
            { title: "Design review", start: coerce(monW1), tone: "indigo" },
            { title: "Standup", start: coerce(wedW2), tone: "emerald" },
            { title: "Prototype", start: coerce(friW2), tone: "rose" },
            { title: "Weekend jam", start: coerce(satW4), tone: "indigo" },
        ];
    }, []);

    const seed = useMemo(() => toSeed(events), [events]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaysEvents = useMemo(() => events.filter((e) => sameDay(e.start, today)), [events, today]);

    const upcomingEvents = useMemo(() => {
        return events
            .filter((e) => e.start > today)
            .sort((a, b) => +a.start - +b.start);
    }, [events, today]);

    const importantEvents = useMemo(() => {
        const imp = events.filter((e) => e.tone === "rose").sort((a, b) => +a.start - +b.start);
        return imp.length ? imp : events.slice(0, 1);
    }, [events]);

    // loading
    if (user === undefined) {
        return (
            <main className="landing-dark min-h-screen">
                <div className="pt-3">
                    <Navbar />
                </div>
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

    // not signed in
    if (!user) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return null;
    }

    return (
        <main className="landing-dark min-h-svh">
            <div className="pt-3">
                <Navbar />
            </div>
            {/* mobile tools under the navbar */}
            <MobileTools />

            <section className="mx-auto w-[min(1500px,96%)] pt-4 pb-4">
                {/* Outer grid stretches children; desktop has a left rail */}
                <div className="grid gap-6 md:grid-cols-[260px_1fr] items-stretch min-h-[calc(100svh-120px)]">
                    {/* Side rail (desktop only) */}
                    <aside className="hidden md:block self-stretch dash-side rounded-2xl p-3">
                        <nav className="grid gap-2">
                            <Link href="/" className="dash-btn">
                                <Home />
                                Home
                            </Link>
                            <Link href="/calendars" className="dash-btn">
                                <Calendar />
                                Calendars
                            </Link>
                            <Link href="/calendars/new" className="dash-btn">
                                <PlusCircle />
                                New
                            </Link>
                            <Link href="/sessions" className="dash-btn">
                                <Share2 />
                                Sessions
                            </Link>
                        </nav>
                    </aside>

                    {/* Main column (no greeting section to reclaim vertical space) */}
                    <div className="grid min-h-0 gap-6 grid-cols-1 md:grid-cols-3 md:grid-rows-[1fr_1fr]">
                        {/* Today */}
                        <DashboardCard title="Today" className="md:col-span-1 md:row-span-1 card-float" cardClass="glass glass-border text-white/90">
                            <ul className="grid gap-2">
                                {todaysEvents.length === 0 && <li className="text-white/60 text-sm">No events today</li>}
                                {todaysEvents.map((e) => (
                                    <li key={e.title} className={`pill ${e.tone === "rose" ? "pill--rose" : e.tone === "emerald" ? "pill--green" : "pill--blue"}`}>
                                        <span>{e.title}</span>
                                        <span className="pill-time">
                                            <Clock className="inline h-3 w-3 mr-1" />
                                            {e.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </DashboardCard>

                        {/* Calendar */}
                        <DashboardCard
                            title="Calendar"
                            className="md:col-span-2 md:row-span-1 card-float"
                            cardClass="glass glass-border text-white/90 flex flex-col min-h-0 h-full"
                            bodyClassName="min-h-0 flex-1 flex w-full"
                        >
                            {/* Mobile: fixed height. Desktop: auto-fill. */}
                            <div className="min-h-0 h-[420px] sm:h-[500px] md:h-auto md:flex-1 w-full">
                                <DashboardCalendar
                                    compact
                                    seed={seed}
                                />
                            </div>
                        </DashboardCard>


                        {/* Notes */}
                        <DashboardCard title="Notes" className="md:col-span-1 md:row-span-1 card-float" cardClass="glass glass-border text-white/90">
                            <ul className="grid gap-2">
                                <li className="pill pill--blue">Call a creative agency</li>
                                <li className="pill pill--green">Buy a book</li>
                            </ul>
                        </DashboardCard>

                        {/* Important */}
                        <DashboardCard title="Important events" className="md:col-span-1 md:row-span-1 card-float" cardClass="glass glass-border text-white/90">
                            <ul className="grid gap-2">
                                {importantEvents.map((e) => (
                                    <li key={e.title} className={`pill ${e.tone === "rose" ? "pill--rose" : "pill--green"}`}>
                                        <span>{e.title}</span>
                                        <span className="pill-time">{e.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                    </li>
                                ))}
                            </ul>
                        </DashboardCard>

                        {/* Upcoming (strictly after today) */}
                        <DashboardCard title="Upcoming events" className="md:col-span-1 md:row-span-1 card-float" cardClass="glass glass-border text-white/90">
                            <ul className="grid gap-2">
                                {upcomingEvents.length === 0 && <li className="text-white/60 text-sm">Nothing upcoming</li>}
                                {upcomingEvents.map((e) => (
                                    <li key={e.title} className={`pill ${e.tone === "rose" ? "pill--rose" : e.tone === "emerald" ? "pill--green" : "pill--blue"}`}>
                                        <span>{e.title}</span>
                                        <span className="pill-time">
                                            {e.start.toLocaleDateString([], { weekday: "short" })}{" "}
                                            {e.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </DashboardCard>
                    </div>
                </div>
            </section>
        </main>
    );
}
