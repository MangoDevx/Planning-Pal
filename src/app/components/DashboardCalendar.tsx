"use client";
import { ArrowBigLeft, ArrowBigRight, Calendar as CalIcon } from "lucide-react";

type Tone = "indigo" | "emerald" | "rose";
type SeedItem = { dayIndex: number; label: string; pos?: "top" | "bottom"; tone?: Tone };

export default function DashboardCalendar({ seed = [] as SeedItem[] }: { seed?: SeedItem[] }) {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const fmt = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric" });
    const weekLabel = `${fmt(start)} – ${fmt(end)}`;
    const weekday = today.getDay();
    const todayIndex = 7 + weekday; // row 2, today's column

    const pill = (tone: Tone) =>
        tone === "emerald"
            ? "from-emerald-100/10 to-emerald-300/10 text-emerald-300 ring-emerald-300/30"
            : tone === "rose"
                ? "from-rose-100/10 to-rose-300/10 text-rose-300 ring-rose-300/30"
                : "from-indigo-100/10 to-indigo-300/10 text-indigo-300 ring-indigo-300/30";

    return (
        <div className="h-full w-full min-h-0 flex flex-col">
            {/* header */}
            <div className="mb-3 flex shrink-0 items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white/90">Week of {weekLabel}</span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80 ring-1 ring-white/15">
                        Current week
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <button className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-white/10 bg-white/5 text-white/80 hover:bg-white/10">
                        <ArrowBigLeft className="h-4 w-4" />
                    </button>
                    <button className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-white/10 bg-white/5 text-white/80 hover:bg-white/10">
                        <CalIcon className="h-4 w-4" />
                    </button>
                    <button className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-white/10 bg-white/5 text-white/80 hover:bg-white/10">
                        <ArrowBigRight className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* weekday labels */}
            <div className="mb-1 grid shrink-0 grid-cols-7 gap-1 text-[10px] font-medium text-white/60">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                    <div key={d} className="px-1">{d}</div>
                ))}
            </div>

            {/* grid grows to fill the rest */}
            <div className="min-h-0 flex-1 grid grid-cols-7 grid-rows-[repeat(4,minmax(0,1fr))] gap-1">
                {Array.from({ length: 28 }).map((_, i) => {
                    const isToday = i === todayIndex;
                    const entry = seed.find(s => s.dayIndex === i);
                    return (
                        <div
                            key={i}
                            className={`${isToday ? "relative rounded-lg bg-white/4 ring-2 ring-accent" : "relative rounded-lg bg-white/4 ring-1 ring-white/8"}`}
                        >
                            {entry && (
                                <div
                                    className={[
                                        "absolute left-1 right-1 z-10 flex items-center gap-1 rounded-md px-1.5 py-1",
                                        "bg-gradient-to-r ring-1 shadow-sm",
                                        pill(entry.tone ?? "indigo"),
                                        entry.pos === "bottom" ? "bottom-1" : "top-1",
                                    ].join(" ")}
                                    title={entry.label}
                                >
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
                                    <span className="block max-w-full whitespace-nowrap overflow-hidden text-ellipsis text-[10px] leading-[12px]">
                                        {entry.label}
                                    </span>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
