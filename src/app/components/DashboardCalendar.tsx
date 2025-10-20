// app/components/DashboardCalendar.tsx
"use client";
import { ArrowBigLeft, ArrowBigRight, Calendar as CalIcon } from "lucide-react";

type Tone = "indigo" | "emerald" | "rose";
type SeedItem = { dayIndex: number; label: string; pos?: "top" | "bottom"; tone?: Tone };

export default function DashboardCalendar({
    seed = [] as SeedItem[],
    compact = false,
}: {
    seed?: SeedItem[];
    compact?: boolean;
}) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthAnchor = new Date(today);
    monthAnchor.setDate(1);
    const monthStartWeekday = monthAnchor.getDay(); // 0..6
    const daysInMonth = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((monthStartWeekday + daysInMonth) / 7);

    // tone → classes
    const pill = (tone: Tone) =>
        tone === "emerald"
            ? "from-emerald-100/10 to-emerald-300/10 text-emerald-300 ring-emerald-300/30"
            : tone === "rose"
                ? "from-rose-100/10 to-rose-300/10 text-rose-300 ring-rose-300/30"
                : "from-indigo-100/10 to-indigo-300/10 text-indigo-300 ring-indigo-300/30";

    // figure today’s index within our month grid
    const offset = monthStartWeekday;

    return (
        <div className={`h-full w-full flex flex-col ${compact ? "text-[11px]" : ""}`}>
            {/* header */}
            <div className={`mb-2 flex shrink-0 items-center justify-between ${compact ? "gap-1" : "mb-3"}`}>
                <div className="flex items-center gap-2">
                    <span className={`font-semibold text-white/90 ${compact ? "text-[12px]" : "text-sm"}`}>
                        {monthAnchor.toLocaleString(undefined, { month: "long", year: "numeric" })}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80 ring-1 ring-white/15">
                        Current month
                    </span>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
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

            {/* labels */}
            <div className="mb-1 grid shrink-0 grid-cols-7 gap-1 text-[10px] font-medium text-white/60">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="px-1">{d}</div>
                ))}
            </div>

            {/* month grid */}
            <div
                className={`min-h-0 flex-1 grid grid-cols-7 gap-1 ${
                    // 5 or 6 rows depending on the month
                    weeks === 6 ? "grid-rows-[repeat(6,minmax(0,1fr))]" : "grid-rows-[repeat(5,minmax(0,1fr))]"
                    }`}
            >
                {Array.from({ length: weeks * 7 }).map((_, idx) => {
                    const cellDate = new Date(monthAnchor);
                    cellDate.setDate(1 + (idx - offset));
                    cellDate.setHours(0, 0, 0, 0);
                    const inMonth = cellDate.getMonth() === monthAnchor.getMonth();
                    const isToday = cellDate.getTime() === today.getTime();
                    const entry = seed.find((s) => s.dayIndex === idx);

                    return (
                        <div
                            key={idx}
                            className={[
                                "relative rounded-lg bg-white/4",
                                isToday ? "ring-2 ring-accent" : "ring-1 ring-white/8",
                                inMonth ? "opacity-100" : "opacity-55"
                            ].join(" ")}
                        >
                            {/* day number */}
                            <div className={`absolute right-1 top-1 text-[10px] select-none ${inMonth ? "text-white/70" : "text-white/50"}`}>
                                {cellDate.getDate()}
                            </div>

                            {entry && (
                                <div
                                    className={[
                                        "absolute left-1 right-1 z-10 flex items-center gap-1 rounded-md px-1.5 py-1",
                                        "bg-gradient-to-r ring-1 shadow-sm",
                                        pill(entry.tone ?? "indigo"),
                                        entry.pos === "bottom" ? "bottom-1" : "top-5"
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
