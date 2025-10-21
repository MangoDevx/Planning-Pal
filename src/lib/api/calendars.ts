import type {
  CalendarsResponse,
  CalendarDto,
  CalendarTask,
  CalendarTaskDto,
} from "@/lib/types/calendar";
import { calendarTaskToDto } from "@/lib/types/calendar";

type FetchCalendarsOptions = {
  calendarId?: string;
  signal?: AbortSignal;
  includeTasks?: boolean;
};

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

function buildUrl(options?: FetchCalendarsOptions) {
  const params = new URLSearchParams();
  if (options?.calendarId) params.set("id", options.calendarId);
  if (options?.includeTasks !== undefined) params.set("includeTasks", String(options.includeTasks));
  const base = resolveBaseUrl();
  const path = "/api/calendars";
  return `${base}${path}${params.toString() ? `?${params.toString()}` : ""}`;
}

export async function fetchCalendars(options?: FetchCalendarsOptions) {
  const url = buildUrl(options);
  const res = await fetch(url, {
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: options?.signal,
  });

  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || `Failed to load calendars (${res.status})`);
  }

  return res.json() as Promise<CalendarsResponse>;
}

export async function saveCalendar(payload: SaveCalendarPayload) {
  const url = buildUrl();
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
