"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CalendarTask, Tone } from "@/lib/types/calendar";
import { buildTonePalette, FALLBACK_TONE_COLOR, resolvePaletteColor } from "@/lib/utils/colorPalette";

export type CalendarTaskFormValues = {
  title: string;
  date: string;
  time: string;
  tone: Tone;
  labelId?: string;
  optional?: boolean;
  reminderEnabled: boolean;
  reminderLeadDays: number;
  reminderTime: string;
};

export default function CalendarTaskModal({
  open,
  mode,
  initialDate,
  task,
  sourceTask,
  onClose,
  onSubmit,
  onDelete,
  colors,
  labels,
  onCreateLabel,
  onUpdateLabel,
  onDeleteLabel,
  labelsError,
  labelsLoading,
  colorsError,
  colorsLoading,
}: {
  open: boolean;
  mode: "create" | "edit";
  initialDate: Date;
  task?: CalendarTaskFormValues;
  sourceTask?: CalendarTask;
  onClose: () => void;
  onSubmit: (values: CalendarTaskFormValues) => void;
  onDelete?: () => void;
  colors: { id: string; slug: string; name: string; hex: string; isDefault: boolean }[];
  labels: { id: string; name: string; colorId?: string; colorSlug?: string; colorHex?: string; colorName?: string }[];
  onCreateLabel: (payload: { name: string; colorId?: string | null }) => Promise<string>;
  onUpdateLabel: (id: string, payload: { name?: string; colorId?: string | null; removeColor?: boolean }) => Promise<void>;
  onDeleteLabel: (id: string) => Promise<void>;
  labelsError?: string;
  labelsLoading?: boolean;
  colorsError?: string;
  colorsLoading?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [tone, setTone] = useState<Tone>("indigo");
  const [labelId, setLabelId] = useState<string>("");
  const [optional, setOptional] = useState<boolean>(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderLeadDays, setReminderLeadDays] = useState(1);
  const [reminderTime, setReminderTime] = useState("09:00");
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerError, setManagerError] = useState<string>();
  const [managerBusyId, setManagerBusyId] = useState<string | null>(null);
  const [creatingLabel, setCreatingLabel] = useState(false);
  const reminderDayOptions = useMemo(() => Array.from({ length: 31 }, (_, index) => index), []);
  const palette = useMemo(() => buildTonePalette(colors), [colors]);

  const findColorById = (id?: string) => (id ? colors.find((color) => color.id === id) : undefined);

  const handleCreateLabel = async (name: string, colorId?: string | null) => {
    try {
      setCreatingLabel(true);
      setManagerError(undefined);
      const newId = await onCreateLabel({ name, colorId });
      if (colorId) {
        const color = findColorById(colorId);
        if (color) {
          setTone(color.slug);
        }
      }
      setLabelId(newId);
      setManagerOpen(false);
    } catch (error) {
      setManagerError(error instanceof Error ? error.message : String(error));
    } finally {
      setCreatingLabel(false);
    }
  };

  const handleUpdateLabel = async (id: string, payload: { name?: string; colorId?: string | null; removeColor?: boolean }) => {
    try {
      setManagerBusyId(id);
      setManagerError(undefined);
      await onUpdateLabel(id, payload);
      if (id === labelId) {
        if (payload.colorId) {
          const color = findColorById(payload.colorId);
          if (color) {
            setTone(color.slug);
          }
        }
      }
    } catch (error) {
      setManagerError(error instanceof Error ? error.message : String(error));
    } finally {
      setManagerBusyId(null);
    }
  };

  const handleDeleteLabel = async (id: string) => {
    if (!window.confirm("Delete this label?")) return;
    try {
      setManagerBusyId(id);
      setManagerError(undefined);
      await onDeleteLabel(id);
      if (labelId === id) {
        setLabelId("");
        const defaultColor = colors.find((c) => c.isDefault) ?? colors[0];
        if (defaultColor) setTone(defaultColor.slug);
      }
    } catch (error) {
      setManagerError(error instanceof Error ? error.message : String(error));
    } finally {
      setManagerBusyId(null);
    }
  };

  useEffect(() => {
    if (!open) return;
    const baseDate = task?.date ?? formatDate(initialDate);
    const baseTime = task?.time ?? formatTime(initialDate);

    setTitle(task?.title ?? "");
    setDate(baseDate);
    setTime(baseTime);
    const defaultColor = colors.find((c) => c.isDefault) ?? colors[0];
    const initialTone = task?.tone ?? defaultColor?.slug ?? "indigo";
    setTone(initialTone);
    setLabelId(task?.labelId ?? "");
    setOptional(task?.optional ?? false);
    setReminderEnabled(task?.reminderEnabled ?? false);
    setReminderLeadDays(task?.reminderLeadDays ?? 1);
    setReminderTime(task?.reminderTime ?? "09:00");
    setManagerOpen(false);
    setManagerError(undefined);
    setManagerBusyId(null);
    setCreatingLabel(false);
  }, [open, task, initialDate, colors]);

  useEffect(() => {
    if (!labelId) return;
    const label = labels.find((l) => l.id === labelId);
    if (label?.colorSlug) {
      setTone(label.colorSlug);
    }
  }, [labelId, labels]);

  useEffect(() => {
    if (labelId) return;
    if (!colors.length) return;
    if (!colors.some((color) => color.slug === tone)) {
      const fallback = colors.find((color) => color.isDefault) ?? colors[0];
      if (fallback) {
        setTone(fallback.slug);
      }
    }
  }, [colors, labelId, tone]);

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
      labelId: labelId || undefined,
      optional,
      reminderEnabled,
      reminderLeadDays,
      reminderTime,
    });
    onClose();
  };

  const updatedByName = sourceTask?.lastUpdatedByName;
  const updatedAtLabel = sourceTask?.lastUpdatedAt
    ? sourceTask.lastUpdatedAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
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
            {mode === "edit" && (updatedByName || updatedAtLabel) && (
              <p className="mt-1 text-[11px] text-white/55">
                {`Last updated by ${updatedByName ?? "Unknown user"}`}
                {updatedAtLabel ? ` • ${updatedAtLabel}` : ""}
              </p>
            )}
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
            <span className="text-xs uppercase tracking-wide text-white/60">Label</span>
            <div className="flex gap-2">
              <select
                value={labelId}
                onChange={(e) => setLabelId(e.target.value)}
                className="flex-1 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
              >
                <option value="">No label</option>
                {labels.map((item) => {
                  const resolved = item.colorHex ?? resolvePaletteColor(item.colorSlug, palette);
                  const descriptor = item.colorName ?? item.colorSlug;
                  return (
                    <option
                      key={item.id}
                      value={item.id}
                      style={resolved ? { color: resolved } : undefined}
                    >
                      {descriptor ? `● ${item.name}` : item.name}
                      {descriptor ? ` (${descriptor})` : ""}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => setManagerOpen(true)}
                className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/20"
              >
                Manage
              </button>
            </div>
            {labelsLoading && <span className="text-[10px] text-white/50">Loading labels…</span>}
            {labelsError && <span className="text-[10px] text-rose-200/80">{labelsError}</span>}
            {labelId && (
              <span className="text-[11px] text-white/50">Color enforced by selected label.</span>
            )}
          </label>

          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Color</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as Tone)}
              className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60 disabled:opacity-50"
              disabled={Boolean(labelId && labels.find((item) => item.id === labelId)?.colorSlug) || !colors.length || colorsLoading}
            >
              {colors.length === 0 ? (
                <option value="">No colors configured</option>
              ) : (
                colors.map((color) => (
                  <option key={color.id} value={color.slug}>
                    {color.name}
                  </option>
                ))
              )}
            </select>
            {colorsLoading && <span className="text-[10px] text-white/50">Loading colors…</span>}
            {colorsError && <span className="text-[10px] text-rose-200/80">{colorsError}</span>}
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

        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white/90">Remind me</p>
              <p className="text-[11px] text-white/60">Send a notification before this task starts.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-white/80">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="h-4 w-4 rounded border border-white/20 bg-white/10"
              />
              Enable
            </label>
          </div>

          {reminderEnabled ? (
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <label className="grid gap-1">
                <span className="text-xs uppercase tracking-wide text-white/60">Days in advance</span>
                <select
                  value={reminderLeadDays}
                  onChange={(e) => setReminderLeadDays(Number(e.target.value))}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
                >
                  {reminderDayOptions.map((day) => (
                    <option key={day} value={day}>
                      {day === 0 ? "Same day" : `${day} day${day === 1 ? "" : "s"} before`}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="text-xs uppercase tracking-wide text-white/60">Send at</span>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
                  step={300}
                  required
                />
              </label>
            </div>
          ) : (
            <p className="text-[11px] text-white/60">Choose 0–30 days and a time to get notified.</p>
          )}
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

      {managerOpen && (
        <LabelManagerModal
          labels={labels}
          colors={colors}
          onClose={() => {
            setManagerOpen(false);
            setManagerError(undefined);
            setManagerBusyId(null);
          }}
          onCreate={handleCreateLabel}
          onUpdate={handleUpdateLabel}
          onDelete={handleDeleteLabel}
          error={managerError}
          busyId={managerBusyId}
          creating={creatingLabel}
          onError={setManagerError}
        />
      )}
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

type LabelManagerModalProps = {
  labels: { id: string; name: string; colorId?: string; colorSlug?: string; colorHex?: string; colorName?: string }[];
  colors: { id: string; slug: string; name: string; hex: string; isDefault: boolean }[];
  error?: string;
  busyId: string | null;
  creating: boolean;
  onClose: () => void;
  onCreate: (name: string, colorId?: string | null) => Promise<void>;
  onUpdate: (id: string, payload: { name?: string; colorId?: string | null; removeColor?: boolean }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onError: (message?: string) => void;
};

function LabelManagerModal({ labels, colors, error, busyId, creating, onClose, onCreate, onUpdate, onDelete, onError }: LabelManagerModalProps) {
  const [drafts, setDrafts] = useState<Record<string, { name: string; colorId: string }>>({});
  const [newName, setNewName] = useState("");
  const [newColorId, setNewColorId] = useState(() => colors.find((color) => color.isDefault)?.id ?? colors[0]?.id ?? "");
  const palette = useMemo(() => buildTonePalette(colors), [colors]);

  useEffect(() => {
    const entries = Object.fromEntries(
      labels.map((label) => [label.id, { name: label.name, colorId: label.colorId ?? "" }])
    );
    setDrafts(entries);
  }, [labels]);

  useEffect(() => {
    if (!newColorId && colors.length > 0) {
      const defaultColor = colors.find((color) => color.isDefault) ?? colors[0];
      if (defaultColor) {
        setNewColorId(defaultColor.id);
      }
    }
  }, [colors, newColorId]);

  const handleSave = async (id: string) => {
    const current = drafts[id];
    const label = labels.find((item) => item.id === id);
    if (!current || !label) return;
    onError(undefined);
    const trimmedName = current.name.trim();
    if (!trimmedName) {
      onError("Label name cannot be empty.");
      return;
    }
    const updates: { name?: string; colorId?: string | null; removeColor?: boolean } = {};
    if (trimmedName !== label.name) {
      updates.name = trimmedName;
    }
    const originalColorId = label.colorId ?? "";
    const draftColorId = current.colorId ?? "";
    if (draftColorId !== originalColorId) {
      if (draftColorId === "") {
        updates.colorId = null;
        updates.removeColor = true;
      } else {
        updates.colorId = draftColorId;
        updates.removeColor = false;
      }
    }
    if (!updates.name && updates.removeColor === undefined && updates.colorId === undefined) return;
    await onUpdate(id, updates);
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newName.trim()) return;
    onError(undefined);
    await onCreate(newName.trim(), newColorId || null);
    setNewName("");
    const defaultColor = colors.find((color) => color.isDefault) ?? colors[0];
    setNewColorId(defaultColor?.id ?? "");
  };

  const newColorPreview =
    colors.find((color) => color.id === newColorId)?.hex ??
    FALLBACK_TONE_COLOR;

  return (
    <div className="absolute inset-0 z-[80] flex items-center justify-center bg-black/75 backdrop-blur-xl p-4">
      <div
        className="relative w-full max-w-lg rounded-3xl border border-white/12 bg-white/8 text-white/90 shadow-[0_18px_46px_rgba(8,12,32,0.38)] backdrop-blur-2xl p-6 space-y-4"
        style={{
          background:
            "linear-gradient(150deg, rgba(255,255,255,0.08) 0%, rgba(37,99,235,0.15) 45%, rgba(15,118,110,0.12) 100%)",
        }}
      >
        <span className="pointer-events-none absolute inset-x-8 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-80" />
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Manage labels</h3>
            <p className="text-xs text-white/60">Labels define shared colors for your tasks.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/20"
          >
            Close
          </button>
        </div>

        {error && <div className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-xs text-rose-100">{error}</div>}

        <div className="space-y-3">
          {labels.length === 0 && <p className="text-sm text-white/60">No labels yet. Create your first label below.</p>}
          {labels.map((label) => {
            const draft = drafts[label.id] ?? { name: label.name, colorId: label.colorId };
            const isDirty = draft.name.trim() !== label.name || draft.colorId !== label.colorId;
            const disabled = busyId === label.id;
            const resolvedColor =
              label.colorHex ??
              resolvePaletteColor(label.colorSlug, palette) ??
              FALLBACK_TONE_COLOR;
            const accentStyle = resolvedColor
              ? { borderLeft: `4px solid ${resolvedColor}`, boxShadow: `inset 4px 0 12px -8px ${resolvedColor}55` }
              : undefined;
            return (
              <div key={label.id} className="rounded-xl border border-white/15 bg-white/5 p-3" style={accentStyle}>
                <div className="grid gap-2 text-sm">
                  <label className="grid gap-1">
                    <span className="text-[11px] uppercase tracking-wide text-white/50">Label name</span>
                    <input
                      value={draft.name}
                      onChange={(event) =>
                        setDrafts((prev) => ({ ...prev, [label.id]: { ...draft, name: event.target.value } }))
                      }
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
                    />
                  </label>
                  <label className="grid gap-1">
                    <span className="text-[11px] uppercase tracking-wide text-white/50">Color</span>
                    <select
                      value={draft.colorId}
                      onChange={(event) =>
                        setDrafts((prev) => ({ ...prev, [label.id]: { ...draft, colorId: event.target.value } }))
                      }
                      className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
                    >
                      <option value="">No color</option>
                      {colors.map((color) => (
                        <option key={color.id} value={color.id}>
                          {color.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2 text-xs text-white/60">
                      <span className="h-3 w-3 rounded-full border border-white/25" style={{ backgroundColor: resolvedColor }} />
                      <span>{label.colorName ?? label.colorSlug ?? "Unassigned"}</span>
                    </div>
                  </label>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void onDelete(label.id)}
                    disabled={disabled}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSave(label.id)}
                    disabled={!isDirty || disabled}
                    className="rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-black hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Save
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreate} className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-2">
          <h4 className="text-sm font-semibold text-white/85">Create new label</h4>
          <label className="grid gap-1 text-sm">
            <span className="text-[11px] uppercase tracking-wide text-white/50">Name</span>
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Sprint review"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-[11px] uppercase tracking-wide text-white/50">Color</span>
            <select
              value={newColorId}
              onChange={(event) => setNewColorId(event.target.value)}
              className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            >
              <option value="">No color</option>
              {colors.map((color) => (
                <option key={color.id} value={color.id}>
                  {color.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span className="h-3 w-3 rounded-full border border-white/25" style={{ backgroundColor: newColorPreview }} />
              <span>{colors.find((color) => color.id === newColorId)?.name ?? "None"}</span>
            </div>
          </label>
          <button
            type="submit"
            disabled={creating || !newName.trim() || !newColorId}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-black hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? "Saving…" : "Create label"}
          </button>
        </form>
      </div>
    </div>
  );
}
