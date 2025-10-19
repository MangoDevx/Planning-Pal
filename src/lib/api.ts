export const API = process.env.NEXT_PUBLIC_API_BASE!;

export function beginLogin(returnUrl = "/") {
  window.location.href = `${API}/api/auth/login?returnUrl=${encodeURIComponent(
    returnUrl
  )}`;
}
