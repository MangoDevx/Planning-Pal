import { CalendarTask } from "@/lib/types/calendar";

export function startOfWeek(d: Date) {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - s.getDay());
  return s;
}

export function dayIndexFromDate(target: Date, weekStart: Date) {
  const diffDays = Math.floor((+target - +weekStart) / 86400000);
  // 0..6 in week 1, 7..13 in week 2, etc. Your calendar renders 4 rows => clamp 0..27 if needed.
  // Here we keep it simple: project into a 4x7 month grid by weeks-from-start:
  const weekOffset = Math.floor(diffDays / 7);
  const dow = target.getDay();
  return 7 * weekOffset + dow;
}

export function deriveToday(events: CalendarTask[], now = new Date()) {
  const y = now.getFullYear(),
    m = now.getMonth(),
    d = now.getDate();
  return events
    .filter(
      (e) =>
        e.start.getFullYear() === y &&
        e.start.getMonth() === m &&
        e.start.getDate() === d
    )
    .sort((a, b) => +a.start - +b.start);
}

export function deriveUpcoming(
  events: CalendarTask[],
  now = new Date(),
  limit = 3
) {
  return events
    .filter((e) => +e.start > +now)
    .sort((a, b) => +a.start - +b.start)
    .slice(0, limit);
}

export function deriveImportant(events: CalendarTask[], limit = 3) {
  return events.filter((e) => e.important).slice(0, limit);
}
