"use client";
import { useMemo } from "react";
import { ArrowBigLeft, ArrowBigRight, Calendar as CalIcon } from "lucide-react";

type Tone = "indigo" | "emerald" | "rose";
export type SeedItem = {
    dayIndex: number;                   // index into this month grid (0..rows*7-1)
    label: string;
    pos?: "top" | "bottom";
    tone?: Tone;
};

export default function DashboardCalendar({ seed = [] as SeedItem[] }: { seed?: SeedItem[] }) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Month frame
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const offset = monthStart.getDay();                 // 0..6, Sunday index
    const totalCells = offset + daysInMonth;
    const rows = Math.ceil(totalCells / 7);             // 5 or 6
    const cells = rows * 7;

    // First cell in the grid = Sunday on/before the 1st
    const gridStart = new Date(monthStart);
    gridStart.setDate(monthStart.getDate() - offset);
    gridStart.setHours(0, 0, 0, 0);

    // Week-of label uses the current week
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const fmt = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric" });
    const weekLabel = `${fmt(weekStart)} – ${fmt(weekEnd)}`;

    const todayIndex = Math.floor((+today - +gridStart) / 86400000);

    const pill = (tone: Tone | undefined) =>
        tone === "emerald"
            ? "from-emerald-100/10 to-emerald-300/10 text-emerald-300 ring-emerald-300/30"
            : tone === "rose"
                ? "from-rose-100/10 to-rose-300/10 text-rose-300 ring-rose-300/30"
                : "from-indigo-100/10 to-indigo-300/10 text-indigo-300 ring-indigo-300/30";

    const seedMap = useMemo(() => {
        const map = new Map<number, SeedItem>();
        for (const item of seed) {
            if (!map.has(item.dayIndex)) map.set(item.dayIndex, item);
        }
        return map;
    }, [seed]);

    return (
        <div className="h-full w-full flex flex-col">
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
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="px-1">
                        {d}
                    </div>
                ))}
            </div>

            {/* month grid (5–6 rows) */}
            <div
                className="min-h-0 flex-1 grid grid-cols-7 gap-1"
                style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
            >
                {Array.from({ length: cells }).map((_, i) => {
                    const d = new Date(gridStart);
                    d.setDate(gridStart.getDate() + i);
                    const inMonth = d.getMonth() === monthStart.getMonth();
                    const isToday = i === todayIndex;

                    const entry = seedMap.get(i);

                    return (
                        <div
                            key={i}
                            className={[
                                "relative rounded-lg bg-white/4",
                                isToday ? "ring-2 ring-accent" : "ring-1 ring-white/8",
                                inMonth ? "opacity-100" : "opacity-55"
                            ].join(" ")}
                        >
                            {/* date number */}
                            <div className="absolute right-1 top-1 text-[10px] font-medium text-white/70">
                                {d.getDate()}
                            </div>

                            {/* event chip */}
                            {entry && (
                                <div
                                    className={[
                                        "absolute left-1 right-1 z-10 flex items-center gap-1 rounded-md px-1.5 py-1",
                                        "bg-gradient-to-r ring-1 shadow-sm",
                                        pill(entry.tone),
                                        entry.pos === "bottom" ? "bottom-1" : "top-1"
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