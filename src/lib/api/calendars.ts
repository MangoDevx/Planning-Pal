import type {
  CalendarsResponse,
  CalendarDto,
  CalendarTask,
  CalendarTaskDto,
} from "@/lib/types/calendar";
import { calendarTaskToDto } from "@/lib/types/calendar";

type SaveCalendarPayload = {
  id?: string;
  name: string;
  tasks: CalendarTask[];
  isPriority?: boolean;
};

type SetPriorityPayload = {
  calendarId: string;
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
  const url = `${base}/api/calendars/list`;
  const res = await fetch(url, {
    credentials: "include",
    headers: { Accept: "application/json" },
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
  const url = `${base}/api/calendars/${calendarId}`;
  const res = await fetch(url, {
    credentials: "include",
    headers: { Accept: "application/json" },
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
  const url = `${base}/api/calendars/priority`;
  const res = await fetch(url, {
    credentials: "include",
    headers: { Accept: "application/json" },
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
  const url = `${base}/api/calendars`;
  const dto = {
    Id: payload.id ?? crypto.randomUUID(),
    Name: payload.name,
    IsPriority: payload.isPriority ?? null,
    Tasks: payload.tasks.map((task) => calendarTaskToDto(task)),
  };

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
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
  const url = `${base}/api/calendars/priority`;
  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      CalendarId: payload.calendarId,
      IsPriority: payload.isPriority,
    }),
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to update priority (${res.status})`);
  }

  return res.json() as Promise<CalendarDto>;
}

export type { CalendarsResponse, CalendarDto, CalendarTaskDto };
