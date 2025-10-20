"use client";

import { FormEvent, useEffect, useState } from "react";
import { Tone } from "@/lib/types/calendar";

export type CalendarTaskFormValues = {
  title: string;
  date: string;
  time: string;
  tone: Tone;
  label?: string;
  optional?: boolean;
};

export default function CalendarTaskModal({
  open,
  mode,
  initialDate,
  task,
  onClose,
  onSubmit,
  onDelete,
}: {
  open: boolean;
  mode: "create" | "edit";
  initialDate: Date;
  task?: CalendarTaskFormValues;
  onClose: () => void;
  onSubmit: (values: CalendarTaskFormValues) => void;
  onDelete?: () => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [tone, setTone] = useState<Tone>("indigo");
  const [label, setLabel] = useState<string>("");
  const [optional, setOptional] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    const baseDate = task?.date ?? formatDate(initialDate);
    const baseTime = task?.time ?? formatTime(initialDate);

    setTitle(task?.title ?? "");
    setDate(baseDate);
    setTime(baseTime);
    setTone(task?.tone ?? "indigo");
    setLabel(task?.label ?? "");
    setOptional(task?.optional ?? false);
  }, [open, task, initialDate]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (!date || !time) return;
    onSubmit({
      title: title.trim(),
      date,
      time,
      tone,
      label: label.trim() || undefined,
      optional,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl glass glass-border p-5 space-y-4 text-white/90"
      >
        <header className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              {mode === "create" ? "Add task" : "Edit task"}
            </h2>
            <p className="text-xs text-white/60">Set name, date, and tone.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 ring-white/15 bg-white/10 hover:bg-white/15"
          >
            Close
          </button>
        </header>

        <div className="grid gap-3 text-sm">
          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Design review"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
              required
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1">
              <span className="text-xs uppercase tracking-wide text-white/60">Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
                required
              />
            </label>
            <label className="grid gap-1">
              <span className="text-xs uppercase tracking-wide text-white/60">Time</span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
                required
              />
            </label>
          </div>

          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Tone</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as Tone)}
              className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            >
              <option value="indigo">Indigo</option>
              <option value="emerald">Emerald</option>
              <option value="rose">Rose</option>
            </select>
          </label>

          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Label (optional)</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Milestone"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-white/80">
            <input
              type="checkbox"
              checked={optional}
              onChange={(e) => setOptional(e.target.checked)}
              className="h-3.5 w-3.5 rounded border border-white/20 bg-white/10"
            />
            Optional task
          </label>
        </div>

        <footer className="flex justify-between gap-3">
          {mode === "edit" && onDelete && (
            <button
              type="button"
              onClick={() => {
                onDelete();
                onClose();
              }}
              className="rounded-lg bg-rose-500/80 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Delete task
            </button>
          )}
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent/90"
          >
            {mode === "create" ? "Add" : "Save"}
          </button>
        </footer>
      </form>
    </div>
  );
}

function formatDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTime(date: Date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
