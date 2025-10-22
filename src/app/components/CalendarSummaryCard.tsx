"use client";

import { forwardRef } from "react";
import Link from "next/link";
import { Calendar as CalendarIcon, Loader2, Pencil, Share2, Star, Trash2, Globe2 } from "lucide-react";
import type { CalendarDto } from "@/lib/api/calendars";
import { CALENDAR_PERMISSION } from "@/lib/types/calendar";
import { formatTimeZoneLabel } from "@/lib/utils/timezone";

type CalendarSummaryCardProps = {
  calendar: CalendarDto;
  isPriority: boolean;
  isUpdatingPriority: boolean;
  onTogglePriority: (calendar: CalendarDto) => void;
  onDelete: (calendar: CalendarDto) => void;
  currentUserId?: string | null;
  onShare?: (calendar: CalendarDto) => void;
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
  if (currentUserId && calendar.LastUpdatedBy && calendar.LastUpdatedBy.toLowerCase() === currentUserId.toLowerCase()) {
    return "You";
  }
  const name = calendar.LastUpdatedByName?.trim();
  if (name && name.length > 0) {
    return name;
  }
  return "Unknown";
}

const CalendarSummaryCard = forwardRef<HTMLDivElement, CalendarSummaryCardProps>(
  ({
    calendar,
    isPriority,
    isUpdatingPriority,
    onTogglePriority,
    onDelete,
    currentUserId,
    onShare,
  }, ref) => {
    CalendarSummaryCard.displayName = "CalendarSummaryCard";
    const updatedAt = parseUpdatedAt(calendar.UpdatedAt);
    const updatedAtLabel = updatedAt
      ? updatedAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
      : "Never";
    const updatedByLabel = describeUpdater(calendar, currentUserId);
    const tasksCount = typeof calendar.TaskCount === "number" ? calendar.TaskCount : (calendar.Tasks?.length ?? 0);
    const isOwner = calendar.IsOwner ?? true;
    const isShared = !isOwner;
    const accessLabel = calendar.AccessLevel === CALENDAR_PERMISSION.Editor ? "Editor" : "Viewer";
    const priorityTitle = isOwner
      ? (isPriority ? "Priority calendar. Click to unset." : "Mark this calendar as your priority view.")
      : "Only the owner can change priority.";
    const showPriorityPill = isOwner && isPriority;
    const timeZoneLabel = formatTimeZoneLabel(calendar.ResolvedTimeZone ?? null);
    const cardBackground = isShared
      ? "linear-gradient(135deg, rgba(180,255,255,0.08) 0%, rgba(59,130,246,0.12) 35%, rgba(59,130,246,0.06) 100%)"
      : "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(37,99,235,0.12) 40%, rgba(15,118,110,0.12) 100%)";

    return (
      <article
        ref={ref}
        className="relative flex flex-col gap-5 rounded-3xl border border-white/12 bg-white/8 p-6 text-white/90 shadow-[0_12px_30px_rgba(8,12,32,0.24)] transition duration-200 hover:-translate-y-[3px] hover:shadow-[0_18px_36px_rgba(8,12,32,0.3)]"
        style={{ background: cardBackground }}
      >

        <header className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/18 text-accent">
              <CalendarIcon className="h-6 w-6" aria-hidden />
              <span className="absolute inset-0 rounded-2xl border border-accent/30" />
            </span>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">{getCalendarName(calendar)}</h2>
              <p className="text-xs text-white/60">
                {updatedAtLabel ? `Last updated ${updatedAtLabel}` : "Not updated yet"}
              </p>
              <p className="text-[11px] text-white/55">
                Updated by: {updatedByLabel}
              </p>
              <p className="flex items-center gap-1 text-[11px] text-white/55">
                <Globe2 className="h-3 w-3" />
                {timeZoneLabel}
              </p>
              {isShared && (
                <p className="flex items-center gap-1 text-[11px] text-sky-200/85">
                  <Share2 className="h-3 w-3" />
                  Shared · {accessLabel}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onTogglePriority(calendar)}
            aria-pressed={isPriority}
            aria-label={priorityTitle}
            title={priorityTitle}
            disabled={isUpdatingPriority || !isOwner}
            className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${isPriority
              ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
              : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"
              }`}
          >
            <Star
              className="h-4 w-4"
              fill={isPriority ? "currentColor" : "none"}
              strokeWidth={isPriority ? 1.5 : 2}
            />
            {isUpdatingPriority && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
          </button>
        </header>

        <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-white/75">
          <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1">
            {tasksCount} {tasksCount === 1 ? "task" : "tasks"}
          </span>
          {isShared && (
            <span className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-1 text-xs font-semibold text-sky-100">
              <Share2 className="h-3.5 w-3.5" />
              Shared {accessLabel === "Editor" ? "· Editor" : "· Viewer"}
            </span>
          )}
          <Link
            href={`/calendars/builder?id=${calendar.Id}`}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85 hover:bg-white/10"
            title="Edit this calendar"
          >
            <Pencil className="h-4 w-4 text-sky-400" />
            Edit
          </Link>
          {isOwner && onShare && (
            <button
              type="button"
              onClick={() => onShare(calendar)}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/12"
              title="Share this calendar"
            >
              <Share2 className="h-4 w-4 text-emerald-300" />
              Share
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(calendar)}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75 hover:bg-rose-500/25 hover:text-white"
            title={isShared ? "Leave this shared calendar" : "Delete this calendar"}
          >
            <Trash2 className="h-4 w-4 text-rose-400" />
            {isShared ? "Leave" : "Delete"}
          </button>
          {showPriorityPill && (
            <span className="inline-flex items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-500/15 px-3 py-1 text-amber-200">
              Priority
            </span>
          )}
        </div>
      </article>
    );
  });

export default CalendarSummaryCard;
