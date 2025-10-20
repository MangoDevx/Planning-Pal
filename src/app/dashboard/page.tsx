"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, Home, PlusCircle, Share2, Menu } from "lucide-react";
import Navbar from "@/app/components/Navbar";
import DashboardCard from "@/app/components/DashboardCard";
import MonthlyCalendar from "@/app/components/MonthlyCalendar";
import SideRail from "@/app/components/SideRail";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import { useCalendars } from "@/lib/hooks/useCalendars";
import { taskDtoToCalendarTask, CalendarTask } from "@/lib/types/calendar";
import { deriveImportant, deriveToday, deriveUpcoming } from "@/lib/utils/calendar-derive";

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
          <Link href="/calendars/builder" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5">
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

function sortByStart(a: CalendarTask, b: CalendarTask) {
  return +a.start - +b.start;
}

export default function Dashboard() {
  const user = useAuthUser();

  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const { calendars, isLoading: calendarsLoading, error: calendarsError } = useCalendars({ enabled: true });

  const priorityCalendar = useMemo(() => {
    if (!calendars.length) return undefined;
    return calendars.find((cal) => cal.IsPriority) ?? (calendars.length === 1 ? calendars[0] : calendars[0]);
  }, [calendars]);

  const allTasks = useMemo(() => {
    if (!priorityCalendar) return [] as CalendarTask[];
    return priorityCalendar.Tasks.map((dto) => taskDtoToCalendarTask(dto, priorityCalendar.Id)).sort(sortByStart);
  }, [priorityCalendar]);

  const visibleTasks = useMemo(() => {
    return allTasks.filter(
      (task) =>
        task.start.getFullYear() === visibleMonth.getFullYear() &&
        task.start.getMonth() === visibleMonth.getMonth()
    );
  }, [allTasks, visibleMonth]);

  const todaysEvents = useMemo(() => deriveToday(allTasks), [allTasks]);
  const upcomingEvents = useMemo(() => deriveUpcoming(allTasks), [allTasks]);
  const importantEvents = useMemo(() => {
    const flagged = deriveImportant(allTasks, 3);
    if (flagged.length > 0) return flagged;
    return allTasks.slice(0, Math.min(3, allTasks.length));
  }, [allTasks]);

  const handleMonthChange = (next: Date) => {
    setVisibleMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  };

  const toneToPill = (tone?: string) =>
    tone === "rose" ? "pill--rose" : tone === "emerald" ? "pill--green" : "pill--blue";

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

  if (!user) {
    if (typeof window !== "undefined") window.location.href = "/login";
    return null;
  }

  return (
    <main className="landing-dark min-h-screen flex flex-col">
      <div className="pt-3">
        <Navbar />
      </div>
      <MobileTools />

      <section className="mx-auto w-[min(1500px,96%)] flex-1 py-3">
        <div className="grid h-full gap-4 md:grid-cols-[260px_1fr] items-stretch">
          <SideRail />

          <div className="grid h-full min-h-0 gap-4 grid-cols-1 md:grid-cols-3 md:[grid-template-rows:minmax(0,1fr)_auto]">
            <DashboardCard title="Today" className="md:col-span-1 md:row-span-1 card-float" cardClass="glass glass-border text-white/90">
              <ul className="grid gap-2">
                {todaysEvents.length === 0 && <li className="text-white/60 text-sm">No events today</li>}
                {todaysEvents.map((task) => (
                  <li key={task.id} className={`pill ${toneToPill(task.tone)}`}>
                    <span>{task.title}</span>
                    <span className="pill-time">
                      <Clock className="inline h-3 w-3 mr-1" />
                      {task.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </li>
                ))}
              </ul>
            </DashboardCard>

            <DashboardCard
              title="Calendar"
              className="md:col-span-2 md:row-span-1 card-float"
              cardClass="glass glass-border text-white/90 flex flex-col min-h-0 h-full"
              bodyClassName="min-h-0 flex-1 flex w-full"
            >
              <div className="min-h-0 h-[420px] sm:h-[500px] md:h-auto md:flex-1 w-full">
                {priorityCalendar ? (
                  <MonthlyCalendar
                    variant="dashboard"
                    isCompact
                    monthCursor={visibleMonth}
                    onMonthChange={handleMonthChange}
                    tasks={visibleTasks}
                    isLoading={calendarsLoading}
                  />
                ) : (
                  !calendarsLoading && (
                    <div className="flex h-full items-center justify-center text-sm text-white/70">
                      No priority calendar found.
                    </div>
                  )
                )}
                {calendarsError && (
                  <p className="mt-2 text-xs text-rose-300/80">{calendarsError}</p>
                )}
              </div>
            </DashboardCard>

            <DashboardCard
              title="Notes"
              className="md:col-span-1 md:row-span-1 card-float"
              cardClass="glass glass-border text-white/90"
              bodyClassName="max-h-60 min-h-0 overflow-y-auto pr-1"
            >
              <ul className="grid gap-2">
                <li className="pill pill--blue">Call a creative agency</li>
                <li className="pill pill--green">Buy a book</li>
              </ul>
            </DashboardCard>

            <DashboardCard
              title="Important events"
              className="md:col-span-1 md:row-span-1 card-float"
              cardClass="glass glass-border text-white/90"
              bodyClassName="max-h-60 min-h-0 overflow-y-auto pr-1"
            >
              <ul className="grid gap-2">
                {importantEvents.length === 0 && <li className="text-white/60 text-sm">No highlighted tasks</li>}
                {importantEvents.map((task) => (
                  <li key={task.id} className={`pill ${toneToPill(task.tone)}`}>
                    <span>{task.title}</span>
                    <span className="pill-time">
                      {task.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </li>
                ))}
              </ul>
            </DashboardCard>

            <DashboardCard
              title="Upcoming events"
              className="md:col-span-1 md:row-span-1 card-float"
              cardClass="glass glass-border text-white/90"
              bodyClassName="max-h-60 min-h-0 overflow-y-auto pr-1"
            >
              <ul className="grid gap-2">
                {upcomingEvents.length === 0 && <li className="text-white/60 text-sm">Nothing upcoming</li>}
                {upcomingEvents.map((task) => (
                  <li key={task.id} className={`pill ${toneToPill(task.tone)}`}>
                    <span>{task.title}</span>
                    <span className="pill-time">
                      {task.start.toLocaleDateString([], { weekday: "short" })}{" "}
                      {task.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </li>
                ))}
              </ul>
            </DashboardCard>
          </div>
        </div>
      </section>
    </main >
  );
}
