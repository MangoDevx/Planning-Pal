"use client";
import { Calendar, ArrowBigLeft, ArrowBigRight } from "lucide-react";

export default function CalendarSlide() {
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - today.getDay());
  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const fmt = (d: Date) =>
    d.toLocaleString(undefined, { month: "short", day: "numeric" });
  const weekLabel = `${fmt(start)} – ${fmt(end)}`;
  const weekday = today.getDay();
  const todayIndex = 7 + weekday;

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-indigo-50 to-white shadow h-[260px] sm:h-[300px] md:h-[340px] lg:h-[360px]">
      <div className="absolute inset-4 flex flex-col rounded-2xl border border-indigo-100/60 bg-white p-3 pb-4 shadow-[inset_0_1px_0_rgba(99,102,241,0.06)]">
        {/* Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-800">
              Week of {weekLabel}
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 ring-1 ring-indigo-100">
              Current week
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-violet-500 hover:bg-slate-100">
              <ArrowBigLeft className="h-4 w-4" />
            </button>
            <button className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
              <Calendar className="h-4 w-4" />
            </button>
            <button className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-violet-500 hover:bg-slate-100">
              <ArrowBigRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Day labels */}
        <div className="mb-1 grid shrink-0 grid-cols-7 gap-1 text-[10px] font-medium text-slate-500">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="px-1">
              {d}
            </div>
          ))}
        </div>

        {/* Grid fills remaining space */}
        <div className="min-h-0 flex-1 grid grid-cols-7 grid-rows-[repeat(4,minmax(0,1fr))] gap-1 text-[10px] text-slate-500">
          {Array.from({ length: 28 }).map((_, i) => {
            const isToday = i === todayIndex;
            return (
              <div
                key={i}
                className={[
                  "relative overflow-hidden rounded-lg border border-slate-100 bg-slate-50/30",
                  isToday && "ring-2 ring-violet-300 bg-violet-50/50",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {i === 6 && (
                  <div
                    className="absolute left-1 right-1 top-1 z-10 flex items-center gap-1 rounded-md bg-gradient-to-r from-indigo-100 to-indigo-200 px-1.5 py-1 text-[10px] leading-[12px] font-medium text-indigo-700 shadow-sm"
                    title="Design meeting with Bob"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span className="block max-w-full whitespace-nowrap overflow-hidden text-ellipsis">
                      Design meeting with Bob
                    </span>
                  </div>
                )}
                {i === 16 && (
                  <div
                    className="absolute left-1 right-1 bottom-1 z-10 flex items-center gap-1 rounded-md bg-gradient-to-r from-emerald-100 to-emerald-200 px-1.5 py-1 text-[10px] leading-[12px] font-medium text-emerald-700 shadow-sm"
                    title="Standup with team (snooze)"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span className="block max-w-full whitespace-nowrap overflow-hidden text-ellipsis">
                      Standup with team (snooze)
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
