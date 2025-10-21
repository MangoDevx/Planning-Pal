"use client";

import { useMemo, useState } from "react";
import { ArrowBigLeft, ArrowBigRight, Calendar as CalendarIcon, Pencil, Plus } from "lucide-react";
import MonthPickerModal from "@/app/components/MonthPickerModal";
import type { CalendarTask, Tone } from "@/lib/types/calendar";

type CalendarVariant = "dashboard" | "workspace";

export type MonthlyCalendarProps = {
  monthCursor: Date;
  onMonthChange: (next: Date) => void;
  tasks: CalendarTask[];
  variant?: CalendarVariant;
  isCompact?: boolean;
  isLoading?: boolean;
  allowTaskActions?: boolean;
  onAddTask?: (day: Date) => void;
  onEditTask?: (task: CalendarTask) => void;
};

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function monthLabel(d: Date) {
  return d.toLocaleString(undefined, { month: "long", year: "numeric" });
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

const toneClassMap: Record<string, string> = {
  indigo: "from-indigo-500/20 to-indigo-400/10 text-indigo-100 ring-indigo-300/30",
  emerald: "from-emerald-500/20 to-emerald-300/10 text-emerald-100 ring-emerald-300/30",
  rose: "from-rose-500/20 to-rose-300/10 text-rose-100 ring-rose-300/30",
  amber: "from-amber-500/20 to-amber-300/10 text-amber-100 ring-amber-300/30",
  violet: "from-violet-500/20 to-violet-300/10 text-violet-100 ring-violet-300/30",
  cyan: "from-cyan-500/20 to-cyan-300/10 text-cyan-100 ring-cyan-300/30",
};

function toneToClasses(tone?: Tone) {
  return tone ? toneClassMap[tone] ?? "from-white/5 to-white/10 text-white/80 ring-white/20" : "from-white/5 to-white/10 text-white/80 ring-white/20";
}

function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function nextMonth(d: Date, delta: number) {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1);
}

function timeLabel(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MonthlyCalendar({
  monthCursor,
  onMonthChange,
  tasks,
  variant = "workspace",
  isCompact = false,
  isLoading = false,
  allowTaskActions = false,
  onAddTask,
  onEditTask,
}: MonthlyCalendarProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const start = useMemo(() => startOfMonth(monthCursor), [monthCursor]);
  const gridStart = useMemo(() => {
    const s = new Date(start);
    s.setDate(s.getDate() - s.getDay());
    return s;
  }, [start]);

  const monthStartWeekday = start.getDay();
  const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((monthStartWeekday + daysInMonth) / 7);
  const totalCells = weeks * 7;

  const todayKey = isoDate(new Date());
  const currentMonthKey = isoDate(startOfMonth(new Date()));
  const monthKey = isoDate(start);
  const isCurrentMonth = currentMonthKey === monthKey;

  const tasksByDay = useMemo(() => {
    const grouped = new Map<string, CalendarTask[]>();
    for (const task of tasks) {
      const key = isoDate(task.start);
      const arr = grouped.get(key) ?? [];
      arr.push(task);
      grouped.set(key, arr);
    }
    for (const arr of grouped.values()) {
      arr.sort((a, b) => +a.start - +b.start);
    }
    return grouped;
  }, [tasks]);

const headerTextClass = isCompact ? "text-[12px]" : "text-sm";
const baseCellClass = [
  "relative transition border border-white/12",
  variant === "dashboard" ? "min-h-[72px]" : "min-h-[110px]",
].join(" ");

  return (
    <div className={`h-full w-full flex flex-col ${isCompact ? "text-[11px]" : "text-xs sm:text-[13px]"}`}>
      <div className={`mb-2 flex shrink-0 items-center justify-between ${isCompact ? "gap-1" : "mb-3"}`}>
        <div className="flex items-center gap-2">
          <span className={`font-semibold text-white/90 ${headerTextClass}`}>
            {monthLabel(start)}
          </span>
          {isCurrentMonth && (
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80 ring-1 ring-white/15">
              Current month
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-white/10 bg-white/5 text-white/80 hover:bg-white/10"
            onClick={() => onMonthChange(nextMonth(start, -1))}
            aria-label="Previous month"
          >
            <ArrowBigLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-white/10 bg-white/5 text-white/80 hover:bg-white/10"
            onClick={() => setPickerOpen(true)}
            aria-label="Pick month"
          >
            <CalendarIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="grid h-7 w-7 place-items-center rounded-lg ring-1 ring-white/10 bg-white/5 text-white/80 hover:bg-white/10"
            onClick={() => onMonthChange(nextMonth(start, 1))}
            aria-label="Next month"
          >
            <ArrowBigRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-1 grid shrink-0 grid-cols-7 gap-1 text-[10px] font-medium text-white/60">
        {weekdayLabels.map((day) => (
          <div key={day} className="px-1">
            {day}
          </div>
        ))}
      </div>

      <div
        className={[
          "relative min-h-0 flex-1 grid grid-cols-7 gap-pxp-px",
          weeks === 6 ? "grid-rows-[repeat(6,minmax(0,1fr))]" : "grid-rows-[repeat(5,minmax(0,1fr))]",
        ].join(" ")}
      >
        {Array.from({ length: totalCells }).map((_, idx) => {
          const cellDate = new Date(gridStart);
          cellDate.setDate(gridStart.getDate() + idx);
          cellDate.setHours(0, 0, 0, 0);
          const key = isoDate(cellDate);
          const inMonth = cellDate.getMonth() === start.getMonth();
          const isToday = key === todayKey;
          const items = inMonth ? tasksByDay.get(key) ?? [] : [];

          return (
            <div
              key={key}
              className={[
                baseCellClass,
                isToday
                  ? "border-2 border-accent bg-accent/20 text-white ring-2 ring-accent ring-inset ring-offset-0"
                  : "",
                inMonth ? (isToday ? "text-white" : "text-white/90") : "text-white/50 bg-white/5",
              ].filter(Boolean).join(" ")}
            >
              <div className="absolute right-1 top-1 text-[10px] text-white/60 select-none">
                {cellDate.getDate()}
              </div>

              {allowTaskActions && inMonth && (
                <button
                  type="button"
                  onClick={() => onAddTask?.(cellDate)}
                  className="absolute left-1 top-1 grid h-5 w-5 place-items-center rounded-md bg-white/10 text-white/80 ring-1 ring-white/15 hover:bg-white/15"
                  aria-label={`Add task for ${cellDate.toLocaleDateString()}`}
                >
                  <Plus className="h-3 w-3" />
                </button>
              )}

              {items.slice(0, variant === "dashboard" ? 2 : 4).map((task, index) => {
                const baseOffset = allowTaskActions ? 28 : 20;
                const gap = variant === "dashboard" ? 26 : 30;
                const top = baseOffset + index * gap;
                return (
                  <div
                    key={task.id}
                    className={[
                      "absolute left-1 right-1 z-10 flex items-center gap-1 rounded-md px-1.5 py-1",
                      "bg-gradient-to-r ring-1 shadow-sm",
                      toneToClasses(task.tone),
                    ].join(" ")}
                    style={{ top }}
                    title={task.title}
                  >
                    {allowTaskActions ? (
                      <button
                        type="button"
                        onClick={() => onEditTask?.(task)}
                        className="grid h-4 w-4 place-items-center rounded bg-white/15 text-white/85 hover:bg-white/25"
                        aria-label={`Edit ${task.title}`}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    ) : (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
                    )}
                    <div className="flex min-w-0 flex-col">
                      <span className="block max-w-full overflow-hidden text-ellipsis whitespace-nowrap text-[10px] leading-[12px]">
                        {task.title}
                      </span>
                      <span className="text-[9px] text-white/70">{timeLabel(task.start)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}

        {isLoading && (
          <div className="absolute inset-0 grid place-items-center rounded-lg bg-black/20 backdrop-blur-sm text-white/70 text-sm">
            Loading tasks…
          </div>
        )}
      </div>

      <MonthPickerModal
        open={pickerOpen}
        initial={start}
        onClose={() => setPickerOpen(false)}
        onPick={(next) => {
          setPickerOpen(false);
          onMonthChange(next);
        }}
      />
    </div>
  );
}
