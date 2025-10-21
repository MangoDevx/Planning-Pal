import type { NoteDto } from "@/lib/types/notes";

function resolveBaseUrl() {
  const base = process.env.NEXT_PUBLIC_API_BASE;
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return base.replace(/\/+$/, "");
}

function buildUrl(path: string, params?: URLSearchParams) {
  const base = resolveBaseUrl();
  const qs = params && Array.from(params.entries()).length > 0 ? `?${params.toString()}` : "";
  return `${base}${path}${qs}`;
}

export async function fetchNotes(options: { includeExpired?: boolean } = {}) {
  const params = new URLSearchParams();
  if (options.includeExpired) params.set("includeExpired", "true");
  const res = await fetch(buildUrl("/api/notes", params), {
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load notes (${res.status})`);
  }

  return res.json() as Promise<NoteDto[]>;
}

export async function createNote(payload: { title: string; body: string; expiresAt?: Date | null }) {
  const res = await fetch(buildUrl("/api/notes"), {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      Title: payload.title,
      Body: payload.body,
      ExpiresAt: payload.expiresAt ? payload.expiresAt.toISOString() : null,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to create note (${res.status})`);
  }

  return res.json() as Promise<NoteDto>;
}

export async function updateNote(id: string, payload: { title: string; body: string; expiresAt?: Date | null }) {
  const res = await fetch(buildUrl(`/api/notes/${id}`), {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      Title: payload.title,
      Body: payload.body,
      ExpiresAt: payload.expiresAt ? payload.expiresAt.toISOString() : null,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to update note (${res.status})`);
  }

  return res.json() as Promise<NoteDto>;
}

export async function deleteNote(id: string) {
  const res = await fetch(buildUrl(`/api/notes/${id}`), {
    method: "DELETE",
    credentials: "include",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to delete note (${res.status})`);
  }
}
