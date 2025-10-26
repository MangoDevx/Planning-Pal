"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { ArrowBigLeft, ArrowBigRight, Bell, Calendar as CalendarIcon, Plus } from "lucide-react";
import MonthPickerModal from "@/app/components/MonthPickerModal";
import type { CalendarTask, Tone } from "@/lib/types/calendar";
import { buildTonePalette, resolvePaletteColor, type TonePalette } from "@/lib/utils/colorPalette";

type CalendarVariant = "dashboard" | "workspace";

export type MonthlyCalendarProps = {
  monthCursor: Date;
  onMonthChange: (next: Date) => void;
  tasks: CalendarTask[];
  tonePalette?: Record<string, string>;
  variant?: CalendarVariant;
  isCompact?: boolean;
  isLoading?: boolean;
  allowTaskActions?: boolean;
  onAddTask?: (day: Date) => void;
  onEditTask?: (task: CalendarTask) => void;
  onTestReminder?: (task: CalendarTask) => Promise<void>;
};

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function monthLabel(d: Date) {
  return d.toLocaleString(undefined, { month: "long", year: "numeric" });
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

type ToneLineStyle = CSSProperties & { ["--tone-color"]?: string };

const FALLBACK_TONE_CLASS = "border-white/25 text-white/80";

function getTonePresentation(tone?: Tone, color?: string, palette?: TonePalette) {
  const resolved = resolvePaletteColor(color, palette) ?? resolvePaletteColor(tone, palette);
  if (resolved) {
    return {
      className: "tone-line",
      style: { "--tone-color": resolved } as ToneLineStyle,
    };
  }
  return { className: FALLBACK_TONE_CLASS, style: undefined };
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

function formatTimeLabel(label: string) {
  const [hours, minutes] = label.split(":").map((segment) => Number(segment));
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return label;
  const stub = new Date();
  stub.setHours(hours, minutes, 0, 0);
  return stub.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatReminderDescription(task: CalendarTask) {
  if (task.reminderLeadDays == null || task.reminderTimeOfDayLabel == null) return null;
  const lead = task.reminderLeadDays;
  const dayLabel = lead === 0 ? "On the day" : `${lead} day${lead === 1 ? "" : "s"} before`;
  const time = formatTimeLabel(task.reminderTimeOfDayLabel);
  return `${dayLabel} at ${time}`;
}

function dayHeaderLabel(d: Date) {
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function MonthlyCalendar({
  monthCursor,
  onMonthChange,
  tasks,
  tonePalette,
  variant = "workspace",
  isCompact = false,
  isLoading = false,
  allowTaskActions = false,
  onAddTask,
  onEditTask,
  onTestReminder,
}: MonthlyCalendarProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [activeDay, setActiveDay] = useState<Date | null>(null);
  const [testingTaskId, setTestingTaskId] = useState<string | null>(null);

  const palette = useMemo(() => buildTonePalette([], tonePalette), [tonePalette]);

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
  "relative transition border border-white/12 overflow-hidden cursor-pointer",
  "hover:border-accent/60 hover:bg-accent/10",
  variant === "dashboard" ? "min-h-[72px]" : "min-h-[110px]",
].join(" ");

  const activeDayKey = activeDay ? isoDate(activeDay) : null;
  const activeTasks = activeDayKey ? tasksByDay.get(activeDayKey) ?? [] : [];
  const canTestReminder = typeof onTestReminder === "function" && process.env.NODE_ENV !== "production";

  const handleTestReminderClick = async (task: CalendarTask) => {
    if (!onTestReminder) return;
    setTestingTaskId(task.id);
    try {
      await onTestReminder(task);
    } catch (error) {
      console.error("Failed to send test reminder", error);
    } finally {
      setTestingTaskId(null);
    }
  };

  if (activeDay) {
    return (
      <div className="flex h-full w-full flex-col">
        <div className="mb-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveDay(null)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-semibold text-white/80 hover:bg-white/10"
          >
            <ArrowBigLeft className="h-4 w-4" /> Back to month
          </button>
          <span className={`${headerTextClass} font-semibold text-white/90`}>{dayHeaderLabel(activeDay)}</span>
          <div className="w-[120px]" />
        </div>

        <div className="mb-4 flex items-center justify-between gap-2 text-xs text-white/60">
          <span>{activeTasks.length} {activeTasks.length === 1 ? "task" : "tasks"}</span>
          {allowTaskActions && (
            <button
              type="button"
              onClick={() => onAddTask?.(activeDay)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" /> Add task
            </button>
          )}
        </div>

        {activeTasks.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-sm text-white/70">
            No tasks scheduled for this day.
          </div>
        ) : (
          <ul className="flex-1 space-y-3 overflow-y-auto pr-1">
            {activeTasks.map((task) => {
              const { className: toneClassName, style: toneStyle } = getTonePresentation(task.tone, task.color, palette);
              const updatedAtLabel = task.lastUpdatedAt ? task.lastUpdatedAt.toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" }) : null;
              const updatedByLabel = task.lastUpdatedByName ?? undefined;
              const reminderCopy = formatReminderDescription(task);
              return (
                <li
                  key={task.id}
                  className={`flex flex-col gap-2 rounded-xl px-4 py-3 text-sm text-white/90 shadow-sm shadow-black/25 ${toneClassName}`}
                  style={toneStyle}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-semibold uppercase tracking-wide opacity-80">{timeLabel(task.start)}</span>
                      <span className="text-base font-semibold text-white/95">{task.title}</span>
                    </div>
                    {allowTaskActions && (
                      <button
                        type="button"
                        onClick={() => onEditTask?.(task)}
                        className="rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/80 hover:bg-white/20"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                  {canTestReminder && (
                    <button
                      type="button"
                      onClick={() => handleTestReminderClick(task)}
                      disabled={testingTaskId === task.id}
                      className="inline-flex items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-400/20 disabled:opacity-60"
                    >
                      {testingTaskId === task.id ? "Sending…" : "Test notification"}
                    </button>
                  )}
                  {(updatedByLabel || updatedAtLabel) && (
                    <p className="text-[11px] text-white/65">
                      {updatedByLabel ? `Updated by ${updatedByLabel}` : "Updated"}
                      {updatedAtLabel ? ` · ${updatedAtLabel}` : ""}
                    </p>
                  )}
                  {reminderCopy && (
                    <p className="flex items-center gap-1 text-[11px] text-white/70">
                      <Bell className="h-3 w-3" />
                      {reminderCopy}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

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
          "relative min-h-0 flex-1 grid grid-cols-7 gap-px",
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
          const items = tasksByDay.get(key) ?? [];
          const maxVisible = variant === "dashboard" ? 3 : 5;
          const showMore = items.length > maxVisible;
          const visibleItems = showMore ? items.slice(0, maxVisible - 1) : items;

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
              onClick={() => setActiveDay(cellDate)}
            >
              <div className="absolute right-1 top-1 text-[10px] text-white/60 select-none">
                {cellDate.getDate()}
              </div>

              {allowTaskActions && inMonth && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onAddTask?.(cellDate);
                  }}
                  className="absolute left-1 top-1 grid h-5 w-5 place-items-center rounded-md bg-white/10 text-white/80 ring-1 ring-white/15 hover:bg-white/15"
                  aria-label={`Add task for ${cellDate.toLocaleDateString()}`}
                >
                  <Plus className="h-3 w-3" />
                </button>
              )}

              <div
                className={`absolute inset-x-1 ${allowTaskActions ? "top-7" : "top-5"} bottom-1 flex flex-col gap-1 overflow-hidden`}
              >
                {visibleItems.map((task) => {
                  const { className: itemToneClass, style: itemToneStyle } = getTonePresentation(task.tone, task.color, palette);
                  const textClass =
                    variant === "dashboard"
                      ? "flex-1 whitespace-nowrap overflow-hidden text-ellipsis"
                      : "flex-1 whitespace-normal break-words";
                  return allowTaskActions ? (
                    <button
                      key={task.id}
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onEditTask?.(task);
                      }}
                      className={`flex items-center gap-2 overflow-hidden text-left text-[10px] sm:text-[11px] leading-tight rounded-lg px-2.5 py-1 ${itemToneClass} transition`}
                      style={itemToneStyle}
                      title={`${task.title} • ${timeLabel(task.start)}`}
                    >
                      <span className={textClass}>{task.title}</span>
                    </button>
                  ) : (
                    <div
                      key={task.id}
                      className={`flex items-center gap-2 overflow-hidden text-[10px] sm:text-[11px] leading-tight rounded-lg px-2.5 py-1 ${itemToneClass}`}
                      style={itemToneStyle}
                      title={`${task.title} • ${timeLabel(task.start)}`}
                    >
                      <span className={textClass}>{task.title}</span>
                    </div>
                  );
                })}
                {showMore && (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setActiveDay(cellDate);
                    }}
                    className="flex items-center justify-center rounded-md border border-white/15 bg-white/5 py-0.5 text-[11px] font-semibold text-white/70 hover:bg-white/10 hover:text-white"
                    aria-label={`View all tasks for ${cellDate.toLocaleDateString()}`}
                  >
                    …
                  </button>
                )}
              </div>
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
