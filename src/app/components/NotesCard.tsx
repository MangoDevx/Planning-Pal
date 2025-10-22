"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import DashboardCard from "@/app/components/DashboardCard";
import { useNotes } from "@/lib/hooks/useNotes";
import { useColors } from "@/lib/hooks/useColors";
import type { Note } from "@/lib/types/notes";
import { buildTonePalette, FALLBACK_TONE_COLOR, resolvePaletteColor } from "@/lib/utils/colorPalette";

type NotesCardProps = {
  className?: string;
  cardClassName?: string;
};

type NoteModalState =
  | { mode: "create" }
  | { mode: "edit"; note: Note };

type NoteFormValues = {
  title: string;
  body: string;
  expiresAt: string;
  colorId: string;
};

const emptyForm: NoteFormValues = {
  title: "",
  body: "",
  expiresAt: "",
  colorId: "",
};

function toDateInputValue(date?: Date) {
  if (!date) return "";
  const pad = (num: number) => num.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}`;
}

function describeExpiration(note: Note) {
  if (!note.expiresAt) return null;
  return `Expires ${note.expiresAt.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })}`;
}

export default function NotesCard({ className = "", cardClassName = "" }: NotesCardProps) {
  const { colors } = useColors();
  const { activeNotes, isLoading, error, createNote, updateNote, deleteNote } = useNotes();
  const [modal, setModal] = useState<NoteModalState | null>(null);
  const [modalError, setModalError] = useState<string>();
  const palette = useMemo(() => buildTonePalette(colors), [colors]);

  const notesToDisplay = activeNotes;

  const startCreate = () => {
    setModal({ mode: "create" });
    setModalError(undefined);
  };

  const startEdit = (note: Note) => {
    setModal({ mode: "edit", note });
    setModalError(undefined);
  };

  const handleDelete = async (note: Note) => {
    if (!window.confirm(`Delete note "${note.title || "Untitled"}"?`)) return;
    await deleteNote(note.id);
    setModal((current) => (current && current.mode === "edit" && current.note.id === note.id ? null : current));
  };

  const handleSave = async (values: { title: string; body: string; expiresAt?: Date | null; colorId?: string | null }, note?: Note) => {
    if (!note) {
      await createNote(values);
    } else {
      const removeColor = !values.colorId && !!note.colorId;
      await updateNote(note.id, { ...values, removeColor });
    }
  };

  return (
    <DashboardCard
      title={`Notes (${notesToDisplay.length})`}
      className={`card-float ${className}`}
      cardClass={`glass glass-border text-white/90 flex flex-col ${cardClassName}`}
      bodyClassName="flex-1 flex flex-col gap-3 min-h-0"
    >
      <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/80 hover:bg-white/15"
          >
            <Plus className="h-4 w-4" />
            Add note
          </button>
        </div>

      {isLoading && (
        <div className="flex flex-1 items-center justify-center text-sm text-white/70">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading notes...
        </div>
      )}

      {!isLoading && error && (
        <div className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      )}

      {!isLoading && notesToDisplay.length === 0 && !error && (
        <p className="text-sm text-white/60">No notes yet. Add your first note to keep track of quick tasks.</p>
      )}

      <ul className="flex-1 space-y-2 overflow-y-auto pr-1">
        {notesToDisplay.map((note) => {
          const resolvedColor =
            note.colorHex ??
            resolvePaletteColor(note.colorSlug, palette);
          const accentStyle = resolvedColor
            ? {
                borderLeft: `4px solid ${resolvedColor}`,
                boxShadow: `inset 4px 0 12px -6px ${resolvedColor}50`,
              }
            : undefined;
          return (
            <li key={note.id} className="glass glass-border rounded-xl p-3" style={accentStyle}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white/90">{note.title || "Untitled note"}</p>
                  {note.body && <p className="mt-1 text-sm text-white/70 whitespace-pre-line">{note.body}</p>}
                  <div className="mt-2 flex flex-col gap-1">
                    {note.colorName || note.colorSlug ? (
                      <span className="text-[11px] uppercase tracking-wide text-white/50">
                        {(note.colorName || note.colorSlug)?.toUpperCase()}
                      </span>
                    ) : null}
                    {describeExpiration(note) && (
                      <span className="text-[11px] font-medium uppercase tracking-wide text-white/40">
                        {describeExpiration(note)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(note)}
                  className="rounded-lg border border-white/15 bg-white/5 p-2 text-white/70 hover:bg-white/10"
                    aria-label="Edit note"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(note)}
                  className="rounded-lg border border-white/15 bg-white/5 p-2 text-white/60 hover:bg-rose-500/30 hover:text-white"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {modal && (
        <NoteModal
          open={Boolean(modal)}
          mode={modal.mode}
          note={modal.mode === "edit" ? modal.note : undefined}
          colors={colors}
          error={modalError}
          onClose={() => {
            setModal(null);
            setModalError(undefined);
          }}
          onSubmit={async (values) => {
            try {
              await handleSave(values, modal.mode === "edit" ? modal.note : undefined);
              setModal(null);
              setModalError(undefined);
            } catch (err) {
              setModalError(err instanceof Error ? err.message : String(err));
            }
          }}
          onDelete={modal.mode === "edit" ? async () => handleDelete(modal.note) : undefined}
        />
      )}
    </DashboardCard>
  );
}

type NoteModalProps = {
  open: boolean;
  mode: "create" | "edit";
  note?: Note;
  colors: { id: string; slug: string; name: string; hex: string; isDefault: boolean }[];
  error?: string;
  onClose: () => void;
  onSubmit: (payload: { title: string; body: string; expiresAt?: Date | null; colorId?: string | null }) => Promise<void>;
  onDelete?: () => Promise<void>;
};

function NoteModal({ open, mode, note, colors, error, onClose, onSubmit, onDelete }: NoteModalProps) {
  const [form, setForm] = useState<NoteFormValues>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  const colorOptions = colors;
  const palette = useMemo(() => buildTonePalette(colors), [colors]);

  const prepareForm = (target?: Note) => {
    if (!target) {
      return {
        ...emptyForm,
      } satisfies NoteFormValues;
    }
    return {
      title: target.title,
      body: target.body,
      expiresAt: toDateInputValue(target.expiresAt),
      colorId: target.colorId ?? "",
    } satisfies NoteFormValues;
  };

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    setForm(prepareForm(mode === "edit" ? note : undefined));
    setSubmitting(false);
  }, [open, mode, note]);

  if (!open) return null;
  if (!mounted) return null;

  const onSubmitInternal = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    const body = form.body.trim();
    if (!title && !body) {
      return;
    }
    const expiresAt = form.expiresAt ? new Date(form.expiresAt) : null;
    if (expiresAt && Number.isNaN(expiresAt.getTime())) {
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ title, body, expiresAt, colorId: form.colorId || null });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedColorHex =
    colorOptions.find((color) => color.id === form.colorId)?.hex ??
    (mode === "edit" ? note?.colorHex ?? resolvePaletteColor(note?.colorSlug, palette) : undefined) ??
    FALLBACK_TONE_COLOR;
  const selectedColorLabel =
    colorOptions.find((color) => color.id === form.colorId)?.name ??
    (mode === "edit" ? note?.colorName ?? note?.colorSlug ?? "None" : "None");

  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/80 backdrop-blur-sm p-4">
      <form onSubmit={onSubmitInternal} className="w-full max-w-md rounded-2xl glass glass-border p-5 space-y-4 text-white/90">
        <header className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{mode === "create" ? "Add note" : "Edit note"}</h2>
            <p className="text-xs text-white/60">Capture quick thoughts and context.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/15"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </header>

        <div className="grid gap-3 text-sm">
          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Title</span>
            <input
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Call the agency"
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Details</span>
            <textarea
              rows={4}
              value={form.body}
              onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))}
              placeholder="Add supporting context..."
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Color</span>
            <select
              value={form.colorId}
              onChange={(event) => setForm((prev) => ({ ...prev, colorId: event.target.value }))}
              className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            >
              <option value="">No color</option>
              {colorOptions.map((color) => (
                <option key={color.id} value={color.id} style={{ color: color.hex }}>
                  ● {color.name}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span className="h-3 w-3 rounded-full border border-white/25" style={{ backgroundColor: selectedColorHex }} />
              <span>{selectedColorLabel}</span>
            </div>
          </label>

          <label className="grid gap-1">
            <span className="text-xs uppercase tracking-wide text-white/60">Expires (optional)</span>
            <input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(event) => setForm((prev) => ({ ...prev, expiresAt: event.target.value }))}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-2 focus:ring-accent/60"
            />
          </label>

          {error && <p className="text-xs text-rose-300/80">{error}</p>}
        </div>

        <footer className="flex justify-between gap-3">
          {mode === "edit" && onDelete && (
            <button
              type="button"
              onClick={async () => {
                setSubmitting(true);
                try {
                  await onDelete();
                  onClose();
                } finally {
                  setSubmitting(false);
                }
              }}
              className="rounded-lg bg-rose-500/80 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Delete
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting && <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />}
            {mode === "create" ? "Save note" : "Update note"}
          </button>
        </footer>
      </form>
    </div>,
    document.body
  );
}
