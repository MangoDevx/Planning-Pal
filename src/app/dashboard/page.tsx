import { Calendar, Clock, Home, LogOut, NotebookPen, PlusCircle, Settings, Share2 } from "lucide-react";
import Link from "next/link";
import DashboardCard from "@/app/components/DashboardCard";
import Navbar from "@/app/components/Navbar";
import { useAuthUser } from "@/app/hooks/useAuthUser";

export default function Dashboard() {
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
        <main className="mx-auto max-w-[1400px] px-4 sm:px-6 py-4 min-h-[92vh]">
            <div className="grid grid-cols-[240px_1fr] gap-5">
                {/* Side nav */}
                <aside className="rounded-2xl border border-foreground/15 bg-white/95 p-3">
                    <div className="px-2 pb-2 text-sm font-semibold text-foreground/80">My Panel</div>
                    <nav className="grid gap-2">
                        <Link href="/" className="dash-side-btn"><Home />Home</Link>
                        <Link href="/calendars" className="dash-side-btn"><Calendar />Calendars</Link>
                        <Link href="/calendars/new" className="dash-side-btn"><PlusCircle />New calendar</Link>
                        <Link href="/sessions" className="dash-side-btn"><Share2 />Session codes</Link>
                    </nav>
                    <div className="mt-auto pt-4">
                        <Link href="/logout" className="dash-side-btn text-green-900"><LogOut />Logout</Link>
                    </div>
                </aside>

                {/* Main */}
                <div className="grid grid-rows-[auto_1fr] gap-5">
                    {/* Hello (slim) */}
                    <section className="dashboard-hello">
                        <div className="avatar">👤</div>
                        <div>
                            <div className="name">Hi, {user.name}</div>
                            <div className="sub">Welcome back</div>
                        </div>
                    </section>

                    {/* Grid */}
                    <div className="grid grid-cols-12 gap-5">
                        {/* Today */}
                        <DashboardCard title="Today" className="col-span-5">
                            <ul className="grid gap-2">
                                <li className="pill pill--green">
                                    <span>Business meeting</span><span className="pill-time"><Clock className="inline h-3 w-3 mr-1" />08:30 AM</span>
                                </li>
                                <li className="pill pill--blue">
                                    <span>Shop for dinner</span><span className="pill-time">11:00 AM</span>
                                </li>
                                <li className="pill pill--rose">
                                    <span>TV: new episode</span><span className="pill-time">10:30 PM</span>
                                </li>
                            </ul>
                        </DashboardCard>

                        {/* Calendar mini */}
                        <DashboardCard title="Calendar" className="col-span-4">
                            <div className="grid h-40 place-items-center text-foreground/60">Mini calendar (TBD)</div>
                        </DashboardCard>

                        {/* Info */}
                        <DashboardCard title="Information" className="col-span-3">
                            <dl className="grid gap-2 text-sm">
                                <div className="flex items-center justify-between"><dt>Active events</dt><dd className="font-semibold">128</dd></div>
                                <div className="flex items-center justify-between"><dt>Completed events</dt><dd className="font-semibold">57</dd></div>
                                <div className="flex items-center justify-between"><dt>Time to next event</dt><dd className="font-semibold">3h 12m</dd></div>
                                <div className="flex items-center justify-between"><dt>Important events</dt><dd className="font-semibold">12</dd></div>
                            </dl>
                        </DashboardCard>

                        {/* Notes */}
                        <DashboardCard title="Notes" className="col-span-5">
                            <ul className="grid gap-2">
                                <li className="pill pill--blue">Call a creative agency</li>
                                <li className="pill pill--green">Buy a book</li>
                            </ul>
                        </DashboardCard>

                        {/* Important */}
                        <DashboardCard title="Important events" className="col-span-4">
                            <ul className="grid gap-2">
                                <li className="pill pill--green">Business meeting<span className="pill-time">2:30 PM</span></li>
                                <li className="pill pill--blue">Release review<span className="pill-time">09:00 AM</span></li>
                            </ul>
                        </DashboardCard>

                        {/* Upcoming */}
                        <DashboardCard title="Upcoming events" className="col-span-3">
                            <ul className="grid gap-2">
                                <li className="pill pill--blue">Standup<span className="pill-time">Today 10:00 AM</span></li>
                                <li className="pill pill--rose">Prototype review<span className="pill-time">Today 3:30 PM</span></li>
                            </ul>
                        </DashboardCard>
                    </div>
                </div>
            </div>
        </main>
    );
}
