import type { ColorDto } from "@/lib/types/colors";

function resolveBaseUrl() {
  const base = process.env.NEXT_PUBLIC_API_BASE;
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return base.replace(/\/+$/, "");
}

export async function fetchColors() {
  const res = await fetch(`${resolveBaseUrl()}/api/colors`, {
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load colors (${res.status})`);
  }

  return res.json() as Promise<ColorDto[]>;
}
