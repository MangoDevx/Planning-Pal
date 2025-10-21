const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

function ensureBaseUrl() {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return API_BASE.replace(/\/$/, "");
}

async function request(path: string, init?: RequestInit) {
  const base = ensureBaseUrl();
  const config: RequestInit = {
    ...init,
    credentials: init?.credentials ?? "include",
  };
  const response = await fetch(`${base}${path}`, config);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request to ${path} failed with status ${response.status}`);
  }

  return response;
}

export function beginLogin(returnUrl = "/") {
  const base = ensureBaseUrl();
  const target = `${base}/api/auth/login?returnUrl=${encodeURIComponent(returnUrl)}`;
  window.location.assign(target);
}

export async function logout() {
  try {
    await request("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
  } catch (error) {
    console.error("Logout failed:", error);
  }
}

export type CurrentUser = { id: string; name: string; avatarUrl?: string | null } | null;

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await request("/api/auth/user");
  return response.json() as Promise<CurrentUser>;
}
