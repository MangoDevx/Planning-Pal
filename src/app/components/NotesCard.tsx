"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import DashboardCard from "@/app/components/DashboardCard";
import { useNotes } from "@/lib/hooks/useNotes";
import type { Note } from "@/lib/types/notes";

type NotesCardProps = {
  className?: string;
  cardClassName?: string;
};

type FormState = {
  title: string;
  body: string;
  expiresAt: string;
};

const emptyForm: FormState = {
  title: "",
  body: "",
  expiresAt: "",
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
  const { activeNotes, isLoading, error, createNote, updateNote, deleteNote } = useNotes();
  const [mode, setMode] = useState<"create" | { id: string } | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setForm(emptyForm);
    setFormError(undefined);
    setMode(null);
  };

  const startCreate = () => {
    setMode("create");
    setForm(emptyForm);
    setFormError(undefined);
  };

  const startEdit = (note: Note) => {
    setMode({ id: note.id });
    setForm({
      title: note.title,
      body: note.body,
      expiresAt: toDateInputValue(note.expiresAt),
    });
    setFormError(undefined);
  };

  const handleDelete = async (note: Note) => {
    if (!window.confirm(`Delete note "${note.title || "Untitled"}"?`)) {
      return;
    }
    try {
      await deleteNote(note.id);
      if (mode && mode !== "create" && mode.id === note.id) {
        resetForm();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    const body = form.body.trim();
    if (!title && !body) {
      setFormError("Add a title or body first.");
      return;
    }
    const expiresAt = form.expiresAt ? new Date(form.expiresAt) : null;
    if (expiresAt && Number.isNaN(expiresAt.getTime())) {
      setFormError("Invalid expiration date.");
      return;
    }

    setSubmitting(true);
    setFormError(undefined);

    try {
      if (mode === "create") {
        await createNote({ title, body, expiresAt });
      } else if (mode && mode !== "create") {
        await updateNote(mode.id, { title, body, expiresAt });
      } else {
        await createNote({ title, body, expiresAt });
      }
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const notesToDisplay = activeNotes;

  return (
    <DashboardCard
      title="Notes"
      className={`card-float ${className}`}
      cardClass={`glass glass-border text-white/90 flex flex-col ${cardClassName}`}
      bodyClassName="flex-1 flex flex-col gap-3 min-h-0"
    >
      <div className="flex items-center justify-between">
        {mode ? (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/80 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/80 hover:bg-white/20"
          >
            <Plus className="h-4 w-4" />
            Add note
          </button>
        )}
      </div>

      {mode && (
        <form onSubmit={handleSubmit} className="glass glass-border rounded-xl p-3 space-y-3">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-white/70">
              Title
              <input
                className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-accent/60"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Call the agency"
              />
            </label>
            <label className="block text-xs font-semibold text-white/70">
              Details
              <textarea
                className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-accent/60"
                rows={3}
                value={form.body}
                onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))}
                placeholder="Add supporting context..."
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-white/70">
            Expires (optional)
            <input
              type="datetime-local"
              className="mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/90 focus:outline-none focus:ring-1 focus:ring-accent/60"
              value={form.expiresAt}
              onChange={(event) => setForm((prev) => ({ ...prev, expiresAt: event.target.value }))}
            />
          </label>
          {formError && <p className="text-xs text-rose-300/80">{formError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-black hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Save note" : "Update note"}
            </button>
          </div>
        </form>
      )}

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

      {!isLoading && notesToDisplay.length === 0 && !mode && !error && (
        <p className="text-sm text-white/60">No notes yet. Add your first note to keep track of quick tasks.</p>
      )}

      <ul className="flex-1 space-y-2 overflow-y-auto pr-1">
        {notesToDisplay.map((note) => (
          <li key={note.id} className="glass glass-border rounded-xl p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-white/90">{note.title || "Untitled note"}</p>
                {note.body && <p className="mt-1 text-sm text-white/70 whitespace-pre-line">{note.body}</p>}
                {describeExpiration(note) && (
                  <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-white/40">
                    {describeExpiration(note)}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(note)}
                  className="rounded-lg border border-white/15 bg-white/5 p-2 text-white/70 hover:bg-white/15"
                  aria-label="Edit note"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(note)}
                  className="rounded-lg border border-white/15 bg-white/5 p-2 text-white/60 hover:bg-rose-500/40 hover:text-white"
                  aria-label="Delete note"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}
