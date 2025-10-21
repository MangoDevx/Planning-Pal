import type { LabelDto } from "@/lib/types/labels";

function resolveBaseUrl() {
  const base = process.env.NEXT_PUBLIC_API_BASE;
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return base.replace(/\/+$/, "");
}

function buildUrl(path: string) {
  return `${resolveBaseUrl()}${path}`;
}

export async function fetchLabels() {
  const res = await fetch(buildUrl("/api/labels"), {
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load labels (${res.status})`);
  }

  return res.json() as Promise<LabelDto[]>;
}

export async function createLabel(payload: { name: string; colorId?: string | null }) {
  const res = await fetch(buildUrl("/api/labels"), {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      Name: payload.name,
      ColorId: payload.colorId ?? null,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to create label (${res.status})`);
  }

  return res.json() as Promise<LabelDto>;
}

export async function updateLabel(id: string, payload: { name?: string; colorId?: string | null; removeColor?: boolean }) {
  const res = await fetch(buildUrl(`/api/labels/${id}`), {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      Name: payload.name,
      ColorId: payload.colorId ?? null,
      RemoveColor: payload.removeColor ?? false,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to update label (${res.status})`);
  }

  return res.json() as Promise<LabelDto>;
}

export async function deleteLabel(id: string) {
  const res = await fetch(buildUrl(`/api/labels/${id}`), {
    method: "DELETE",
    credentials: "include",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to delete label (${res.status})`);
  }
}
