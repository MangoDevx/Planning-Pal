"use client";
import { Calendar as CalIcon, ArrowBigLeft, ArrowBigRight } from "lucide-react";

export default function CalendarSlide({ fluid = false }: { fluid?: boolean }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // ----- Month frame (5–6 rows) -----
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const offset = monthStart.getDay(); // Sunday=0
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const totalCells = offset + daysInMonth;
  const rows = Math.ceil(totalCells / 7); // 5 or 6 rows

  // First cell = Sunday on/before the 1st
  const gridStart = new Date(monthStart);
  gridStart.setDate(monthStart.getDate() - offset);
  gridStart.setHours(0, 0, 0, 0);

  // “current week” label
  const wkStart = new Date(today);
  wkStart.setDate(today.getDate() - today.getDay());
  const wkEnd = new Date(wkStart);
  wkEnd.setDate(wkStart.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleString(undefined, { month: "short", day: "numeric" });
  const weekLabel = `${fmt(wkStart)} – ${fmt(wkEnd)}`;

  // Today’s index in the grid
  const todayIndex = Math.floor((+today - +gridStart) / 86400000);

  // ----- Static demo events (indices relative to gridStart) -----
  const chips: Array<{ idx: number; where: "top" | "bottom"; kind: "indigo" | "emerald" | "rose"; text: string }> = [
    { idx: 1, where: "top", kind: "indigo", text: "Design review" },          // Mon week 1
    { idx: 3 + 7, where: "top", kind: "emerald", text: "Standup" },           // Wed week 2
    { idx: 5 + 7, where: "bottom", kind: "rose", text: "Prototype" },         // Fri week 2
    { idx: 6 + 21, where: "top", kind: "indigo", text: "Weekend jam" },       // Sat week 4
  ];

  const chipClass = (kind: "indigo" | "emerald" | "rose") =>
    kind === "emerald"
      ? "from-emerald-100 to-emerald-200 text-emerald-700"
      : kind === "rose"
        ? "from-rose-100 to-rose-200 text-rose-700"
        : "from-indigo-100 to-indigo-200 text-indigo-700";

  return (
    <div
      className={[
        "relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-icon/10 to-white shadow",
        fluid ? "h-full" : "h-[260px] sm:h-[300px] md:h-[340px] lg:h-[360px]",
      ].join(" ")}
    >
      <div className="absolute inset-4 pb-4 flex flex-col rounded-2xl border border-slate-100/60 bg-white p-3 shadow-[inset_0_1px_0_rgba(99,102,241,0.06)]">
        {/* Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-800">Week of {weekLabel}</span>
            <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-surface ring-1 ring-indigo-100">
              Current
            </span>
          </div>
          <div className="flex items-center gap-2 px-1">
            <button className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-surface hover:bg-slate-100">
              <ArrowBigLeft className="h-4 w-4" />
            </button>
            <button className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
              <CalIcon className="h-4 w-4" />
            </button>
            <button className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-surface hover:bg-slate-100">
              <ArrowBigRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday labels */}
        <div className="mb-1 grid shrink-0 grid-cols-7 gap-1 text-[10px] font-medium text-slate-500">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="px-1">
              {d}
            </div>
          ))}
        </div>

        {/* Month grid (5–6 rows) */}
        <div
          className="min-h-0 flex-1 grid grid-cols-7 gap-1 text-[10px] text-slate-600"
          style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: rows * 7 }).map((_, i) => {
            const cellDate = new Date(gridStart);
            cellDate.setDate(gridStart.getDate() + i);
            const inThisMonth = cellDate.getMonth() === monthStart.getMonth();
            const isToday = i === todayIndex;

            return (
              <div
                key={i}
                className={[
                  "relative overflow-hidden rounded-lg border bg-slate-50/50",
                  isToday ? "ring-2 ring-surface border-slate-200" : "border-slate-100",
                  inThisMonth ? "opacity-100" : "opacity-60",
                ].join(" ")}
              >
                {/* date number */}
                <div className="absolute right-1 top-1 text-[10px] font-medium text-slate-500">
                  {cellDate.getDate()}
                </div>

                {/* static demo chips */}
                {chips
                  .filter((c) => c.idx === i)
                  .map((c, k) => (
                    <div
                      key={k}
                      className={[
                        "absolute left-1 right-1 z-10 flex items-center gap-1 rounded-md px-1.5 py-1",
                        "bg-gradient-to-r shadow-sm",
                        chipClass(c.kind),
                        c.where === "bottom" ? "bottom-1" : "top-1",
                      ].join(" ")}
                      title={c.text}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current/80" />
                      <span className="block max-w-full whitespace-nowrap overflow-hidden text-ellipsis leading-[12px]">
                        {c.text}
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