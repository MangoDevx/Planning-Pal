const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

function ensureBaseUrl() {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return API_BASE.replace(/\/$/, "");
}

export type PushSubscriptionPayload = {
  Endpoint: string;
  Keys: { P256dh: string; Auth: string };
  ExpirationTimeUnixMs?: number | null;
  Platform?: string | null;
  UserAgent?: string | null;
};

export async function fetchPushPublicKey(): Promise<string | null> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/api/notifications/key`, { cache: "no-store" });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch push key (${res.status})`);
  }
  const data = (await res.json()) as { PublicKey?: string };
  return data?.PublicKey ?? null;
}

export async function savePushSubscription(payload: PushSubscriptionPayload): Promise<void> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/api/notifications/subscribe`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    throw new Error("Authentication required for push subscription");
  }

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to save subscription (${res.status})`);
  }
}

export async function sendTestTaskReminder(taskId: string, calendarId: string): Promise<void> {
  const base = ensureBaseUrl();
  const res = await fetch(`${base}/api/notifications/tasks/${taskId}/test`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ CalendarId: calendarId }),
  });

  if (res.status === 403) {
    throw new Error("Test notifications are only available in the development environment.");
  }

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to send test notification (${res.status})`);
  }
}
