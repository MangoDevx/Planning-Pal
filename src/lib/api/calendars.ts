import type {
  CalendarsResponse,
  CalendarDto,
  CalendarTask,
  CalendarTaskDto,
  CalendarShareDto,
  CalendarPermissionLevel,
  CalendarInviteDto,
} from "@/lib/types/calendar";
import { calendarTaskToDto } from "@/lib/types/calendar";
import { getUserTimeZone } from "@/lib/utils/timezone";

type SaveCalendarPayload = {
  id?: string;
  name: string;
  tasks: CalendarTask[];
  isPriority?: boolean;
};

type SetPriorityPayload = {
  calendarId: string;
  sessionId?: string | null;
  isPriority: boolean;
};

function resolveBaseUrl() {
  const base = process.env.NEXT_PUBLIC_API_BASE;
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE is not configured");
  }
  return base.replace(/\/+$/, "");
}

export async function fetchCalendarSummaries(signal?: AbortSignal) {
  const base = resolveBaseUrl();
  const timeZone = getUserTimeZone();
  const url = new URL("/api/calendars/list", base);
  if (timeZone) {
    url.searchParams.set("tz", timeZone);
  }

  const res = await fetch(url.toString(), {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(timeZone ? { "Time-Zone": timeZone } : {}),
    },
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load calendars (${res.status})`);
  }

  return res.json() as Promise<CalendarsResponse>;
}

export async function fetchCalendarById(calendarId: string, signal?: AbortSignal) {
  const base = resolveBaseUrl();
  const timeZone = getUserTimeZone();
  const url = new URL(`/api/calendars/${calendarId}`, base);
  if (timeZone) {
    url.searchParams.set("tz", timeZone);
  }

  const res = await fetch(url.toString(), {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(timeZone ? { "Time-Zone": timeZone } : {}),
    },
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load calendar (${res.status})`);
  }

  return res.json() as Promise<CalendarDto>;
}

export async function fetchPriorityCalendar(signal?: AbortSignal) {
  const base = resolveBaseUrl();
  const timeZone = getUserTimeZone();
  const url = new URL("/api/calendars/priority", base);
  if (timeZone) {
    url.searchParams.set("tz", timeZone);
  }

  const res = await fetch(url.toString(), {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(timeZone ? { "Time-Zone": timeZone } : {}),
    },
    cache: "no-store",
    signal,
  });

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load priority calendar (${res.status})`);
  }

  return res.json() as Promise<CalendarDto>;
}

export async function saveCalendar(payload: SaveCalendarPayload) {
  const base = resolveBaseUrl();
  const timeZone = getUserTimeZone();
  const url = `${base}/api/calendars`;
  const dto = {
    Id: payload.id ?? crypto.randomUUID(),
    Name: payload.name,
    IsPriority: payload.isPriority ?? null,
    TimeZone: timeZone ?? null,
    Tasks: payload.tasks.map((task) => calendarTaskToDto(task, timeZone)),
  };

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(timeZone ? { "Time-Zone": timeZone } : {}),
    },
    body: JSON.stringify(dto),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to save calendar (${res.status})`);
  }

  return res.json() as Promise<CalendarDto>;
}

export async function setPriorityCalendar(payload: SetPriorityPayload) {
  const base = resolveBaseUrl();
  const timeZone = getUserTimeZone();
  const url = `${base}/api/calendars/priority`;
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(timeZone ? { "Time-Zone": timeZone } : {}),
    },
    body: JSON.stringify({
      CalendarId: payload.calendarId,
      SessionId: payload.sessionId ?? null,
      IsPriority: payload.isPriority,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to update priority (${res.status})`);
  }

  return res.json() as Promise<CalendarDto>;
}

export async function deleteCalendar(calendarId: string): Promise<void> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/${calendarId}`;
  const res = await fetch(url, {
    method: "DELETE",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  if (res.status === 404) {
    return;
  }

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to delete calendar (${res.status})`);
  }
}

export async function fetchCalendarShares(calendarId: string, signal?: AbortSignal) {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/${calendarId}/shares`;
  const res = await fetch(url, {
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load shares (${res.status})`);
  }

  return res.json() as Promise<CalendarShareDto[]>;
}

export async function shareCalendar(
  calendarId: string,
  payload: { email: string; permission: CalendarPermissionLevel },
): Promise<CalendarShareDto> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/${calendarId}/shares`;

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      Email: payload.email,
      Permission: payload.permission,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to share calendar (${res.status})`);
  }

  return res.json() as Promise<CalendarShareDto>;
}

export async function updateCalendarSharePermission(
  calendarId: string,
  sessionId: string,
  permission: CalendarPermissionLevel,
): Promise<CalendarShareDto> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/${calendarId}/shares/${sessionId}/permission`;

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ Permission: permission }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to update permission (${res.status})`);
  }

  return res.json() as Promise<CalendarShareDto>;
}

export async function revokeCalendarShare(calendarId: string, sessionId: string): Promise<void> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/${calendarId}/shares/${sessionId}/revoke`;
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: "{}",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to revoke access (${res.status})`);
  }
}

export async function leaveCalendarSession(calendarId: string): Promise<void> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/${calendarId}/leave`;
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: "{}",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to leave calendar (${res.status})`);
  }
}

export async function acceptCalendarInvite(sessionId: string): Promise<CalendarShareDto> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/invites/${sessionId}/accept`;
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: "{}",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to accept invite (${res.status})`);
  }

  return res.json() as Promise<CalendarShareDto>;
}

export async function declineCalendarInvite(sessionId: string): Promise<void> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/invites/${sessionId}/decline`;
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: "{}",
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to decline invite (${res.status})`);
  }
}

export async function acceptCalendarShare(token: string): Promise<CalendarShareDto> {
  const base = resolveBaseUrl();
  const url = `${base}/api/calendars/shares/accept`;

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ Token: token }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to accept share (${res.status})`);
  }

  return res.json() as Promise<CalendarShareDto>;
}

export type {
  CalendarsResponse,
  CalendarDto,
  CalendarTaskDto,
  CalendarShareDto,
  CalendarInviteDto,
  CalendarPermissionLevel,
};
