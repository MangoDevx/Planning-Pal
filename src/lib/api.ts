const API = process.env.NEXT_PUBLIC_API_BASE;

export function beginLogin(returnUrl = "/") {
  const target = `${API}/api/auth/login?returnUrl=${encodeURIComponent(
    returnUrl
  )}`;
  window.location.assign(target);
}

export async function logout() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE}/api/auth/logout`,
    {
      method: "POST",
      credentials: "include",
    }
  );

  // clear local state if needed
  if (res.ok) {
    window.location.href = "/";
  } else {
    console.error("Logout failed:", await res.text());
  }
}

export async function getuser() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/api/auth/user`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to fetch user");
  return res.json();
}
