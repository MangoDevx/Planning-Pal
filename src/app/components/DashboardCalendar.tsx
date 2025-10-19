"use client";
import { Calendar as CalIcon, ArrowBigLeft, ArrowBigRight } from "lucide-react";

type Event = { id: string; dayIndex: number; pos: "top" | "bottom"; label: string; tone: "indigo" | "emerald" | "rose" };

const seed: Event[] = [
    { id: "e1", dayIndex: 1, pos: "top", label: "Design review", tone: "indigo" },
    { id: "e2", dayIndex: 3, pos: "bottom", label: "Standup w/ team", tone: "emerald" },
    { id: "e3", dayIndex: 5, pos: "top", label: "Prototype sync", tone: "rose" },
];

export default function DashboardCalendar() {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const fmt = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric" });
    const weekLabel = `${fmt(start)} – ${fmt(end)}`;
    const weekday = today.getDay();
    const todayIndex = 7 + weekday; // same as CalendarSlide's placement

    return (
        <div className="relative h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-[color-mix(in_oklch,white_4%,transparent)]">
            <div className="absolute inset-4 flex flex-col rounded-2xl border border-white/10 bg-[color-mix(in_oklch,white_6%,transparent)] p-3 pb-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
                {/* Header */}
                <div className="mb-3 flex shrink-0 items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white/90">
                            Week of {weekLabel}
                        </span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80 ring-1 ring-white/15">
                            Current week
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/80 hover:bg-white/10">
                            <ArrowBigLeft className="h-4 w-4" />
                        </button>
                        <button className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/90 hover:bg-white/10">
                            <CalIcon className="h-4 w-4" />
                        </button>
                        <button className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/80 hover:bg-white/10">
                            <ArrowBigRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Day labels */}
                <div className="mb-1 grid shrink-0 grid-cols-7 gap-1 text-[10px] font-medium text-white/60">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                        <div key={d} className="px-1">{d}</div>
                    ))}
                </div>

                {/* Grid */}
                <div className="min-h-0 flex-1 grid grid-cols-7 grid-rows-[repeat(4,minmax(0,1fr))] gap-1 text-[10px] text-white/60">
                    {Array.from({ length: 28 }).map((_, i) => {
                        const isToday = i === todayIndex;
                        const evts = seed.filter(e => (e.pos === "top" ? i % 7 : i % 7) === e.dayIndex);
                        return (
                            <div
                                key={i}
                                className={[
                                    "relative overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]",
                                    isToday && "ring-2 ring-[var(--color-accent)] bg-white/[0.06]",
                                ].filter(Boolean).join(" ")}
                            >
                                {evts.map((e) => (
                                    <div
                                        key={e.id}
                                        className={[
                                            "absolute left-1 right-1 z-10 flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] leading-[12px] font-medium shadow-sm",
                                            e.pos === "top" ? "top-1" : "bottom-1",
                                            e.tone === "indigo" && "bg-indigo-500/15 text-indigo-200 ring-1 ring-indigo-400/20",
                                            e.tone === "emerald" && "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/20",
                                            e.tone === "rose" && "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/20",
                                        ].join(" ")}
                                        title={e.label}
                                    >
                                        <span
                                            className={[
                                                "h-1.5 w-1.5 shrink-0 rounded-full",
                                                e.tone === "indigo" && "bg-indigo-400",
                                                e.tone === "emerald" && "bg-emerald-400",
                                                e.tone === "rose" && "bg-rose-400",
                                            ].join(" ")}
                                        />
                                        <span className="block max-w-full whitespace-nowrap overflow-hidden text-ellipsis">
                                            {e.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
