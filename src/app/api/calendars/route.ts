import { NextResponse } from "next/server";
import type { CalendarDto } from "@/lib/types/calendar";

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function iso(date: Date) {
  return date.toISOString();
}

function buildTask(
  calendarId: string,
  name: string,
  dayOffset: number,
  hour: number,
  color: string,
  weight: number,
  optional = false
) {
  const monthStart = startOfMonth(new Date());
  const day = new Date(monthStart);
  day.setDate(day.getDate() + dayOffset);
  day.setHours(hour, 0, 0, 0);

  return {
    Name: name,
    Time: iso(day),
    Offset: "+00:00",
    Label: `${calendarId}-${name}`,
    Color: color,
    Optional: optional,
    Weight: weight,
    LastUpdatedBy: "Planning Pal",
    LastUpdatedAt: new Date().toISOString(),
  };
}

function mockCalendars(): CalendarDto[] {
  return [
    {
      Id: "priority-calendar",
      Name: "Priority Launch",
      IsPriority: true,
      Tasks: [
        buildTask("priority", "Design review", 2, 9, "indigo", 0.8),
        buildTask("priority", "Standup", 5, 11, "emerald", 0.5, true),
        buildTask("priority", "Prototype sprint", 9, 14, "rose", 0.9),
        buildTask("priority", "Partner sync", 18, 10, "indigo", 0.4),
      ],
    },
    {
      Id: "secondary-calendar",
      Name: "Growth Experiments",
      Tasks: [
        buildTask("secondary", "Ideation", 3, 13, "emerald", 0.6),
        buildTask("secondary", "Campaign review", 7, 15, "rose", 0.7),
        buildTask("secondary", "Metrics retro", 12, 10, "indigo", 0.5),
      ],
    },
  ];
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedId = url.searchParams.get("id");
  const calendars = mockCalendars();
  const filtered = requestedId
    ? calendars.filter((cal) => cal.Id === requestedId)
    : calendars;

  return NextResponse.json({
    UserID: "mock-user",
    Calendars: filtered,
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  return NextResponse.json({ ok: true, calendar: body });
}
