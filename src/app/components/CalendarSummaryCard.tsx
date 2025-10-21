"use client";

import Link from "next/link";
import { Calendar as CalendarIcon, Loader2, Pencil, Star, Trash2 } from "lucide-react";
import type { CalendarDto } from "@/lib/api/calendars";

type CalendarSummaryCardProps = {
  calendar: CalendarDto;
  isPriority: boolean;
  isUpdatingPriority: boolean;
  onTogglePriority: (calendar: CalendarDto) => void;
  onDelete: (calendar: CalendarDto) => void;
  currentUserId?: string | null;
};

function getCalendarName(calendar: CalendarDto) {
  const name = calendar.Name?.trim();
  return name && name.length > 0 ? name : "Untitled calendar";
}

function parseUpdatedAt(timestamp?: string | null) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  return Number.isNaN(+date) ? null : date;
}

function describeUpdater(calendar: CalendarDto, currentUserId?: string | null) {
  if (!calendar.LastUpdatedBy) return "Unknown";
  if (currentUserId && calendar.LastUpdatedBy.toLowerCase() === currentUserId.toLowerCase()) {
    return "You";
  }
  return `User ${calendar.LastUpdatedBy.slice(0, 8)}`;
}

export default function CalendarSummaryCard({
  calendar,
  isPriority,
  isUpdatingPriority,
  onTogglePriority,
  onDelete,
  currentUserId,
}: CalendarSummaryCardProps) {
  const updatedAt = parseUpdatedAt(calendar.UpdatedAt);
  const updatedAtLabel = updatedAt
    ? updatedAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "Never";
  const updatedByLabel = describeUpdater(calendar, currentUserId);
  const tasksCount = calendar.Tasks?.length ?? 0;
  const priorityTitle = isPriority ? "Priority calendar. Click to unset." : "Mark this calendar as your priority view.";

  return (
    <article className="glass glass-border rounded-3xl p-6 flex flex-col gap-5 text-white/90 transition hover:bg-white/10">
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <CalendarIcon className="h-6 w-6" aria-hidden />
          </span>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{getCalendarName(calendar)}</h2>
            <p className="text-xs text-white/60">
              Last updated {updatedAtLabel} · {updatedByLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onTogglePriority(calendar)}
          aria-pressed={isPriority}
          aria-label={priorityTitle}
          title={priorityTitle}
          disabled={isUpdatingPriority}
          className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
            isPriority
              ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
              : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
          }`}
        >
          <Star
            className="h-4 w-4"
            fill={isPriority ? "currentColor" : "none"}
            strokeWidth={isPriority ? 1.5 : 2}
          />
          <span>{isPriority ? "Priority" : "Set priority"}</span>
          {isUpdatingPriority && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
        <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1">
          {tasksCount} {tasksCount === 1 ? "task" : "tasks"}
        </span>
        {calendar.IsPriority && (
          <span className="inline-flex items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-500/15 px-3 py-1 text-amber-200">
            Priority calendar
          </span>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-3">
        <Link
          href={`/calendars/builder?id=${calendar.Id}`}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/10"
          title="Edit this calendar"
        >
          <Pencil className="h-4 w-4 text-sky-400" />
          Edit
        </Link>
        <button
          type="button"
          onClick={() => onDelete(calendar)}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75 hover:bg-rose-500/25 hover:text-white"
          title="Delete this calendar"
        >
          <Trash2 className="h-4 w-4 text-rose-400" />
          Delete
        </button>
      </div>
    </article>
  );
}
