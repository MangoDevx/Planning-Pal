const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

function ensureApiBase() {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return API_BASE.replace(/\/$/, "");
}

async function request(path: string, init?: RequestInit) {
  const base = ensureApiBase();
  const config: RequestInit = {
    ...init,
    credentials: init?.credentials ?? "include",
  };
  const res = await fetch(`${base}${path}`, config);
  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Request to ${path} failed with status ${res.status}`);
  }
  return res;
}

export function beginLogin(returnUrl = "/") {
  const base = ensureApiBase();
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

export async function getuser() {
  const res = await request("/api/auth/user");
  return res.json();
}
