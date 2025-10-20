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
};

type SaveCalendarPayload = {
  id?: string;
  name: string;
  tasks: CalendarTask[];
};

function buildUrl(options?: FetchCalendarsOptions) {
  const params = new URLSearchParams();
  if (options?.calendarId) params.set("id", options.calendarId);
  const base = process.env.NEXT_PUBLIC_CALENDARS_API?.replace(/\/$/, "");
  const path = "/api/calendars";
  if (base) {
    return `${base}${path}${params.toString() ? `?${params.toString()}` : ""}`;
  }
  return `${path}${params.toString() ? `?${params.toString()}` : ""}`;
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
  const dto: CalendarDto = {
    Id: payload.id ?? crypto.randomUUID(),
    Name: payload.name,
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

  return res.json() as Promise<{ ok: true; calendar: CalendarDto }>;
}

export type { CalendarsResponse, CalendarDto, CalendarTaskDto };
