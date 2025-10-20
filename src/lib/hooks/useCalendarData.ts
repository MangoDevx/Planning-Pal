import { useEffect, useMemo, useState } from "react";

export type Tone = "indigo" | "emerald" | "rose";
export type CalEvent = {
  id: string;
  title: string;
  start: Date; // inclusive
  end: Date; // optional if all-day
  tone?: Tone;
  important?: boolean;
};

type State = {
  calendarId: string;
  events: CalEvent[];
  isLoading: boolean;
  error?: string;
  setCalendarId: (id: string) => void;
};

export function useCalendarData(initialId = "primary"): State {
  const [calendarId, setCalendarId] = useState(initialId);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(undefined);

    // TODO: replace with real API call
    (async () => {
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());

      const mk = (
        dOff: number,
        h: number,
        title: string,
        tone: Tone,
        important?: boolean
      ): CalEvent => {
        const d = new Date(startOfWeek);
        d.setDate(d.getDate() + dOff);
        d.setHours(h, 0, 0, 0);
        return {
          id: `${title}-${d.toISOString()}`,
          title,
          start: d,
          end: new Date(d),
          tone,
          important,
        };
      };

      const mock: Record<string, CalEvent[]> = {
        primary: [
          mk(1, 9, "Design review", "indigo"),
          mk(10, 11, "Standup", "emerald"),
          mk(12, 15, "Prototype", "rose", true),
          mk(27, 18, "Weekend jam", "indigo"),
        ],
        alt: [
          mk(0, 10, "Kickoff", "emerald", true),
          mk(2, 14, "Pairing", "indigo"),
          mk(4, 16, "Retro", "rose"),
        ],
      };

      const data = mock[calendarId] ?? [];
      if (alive) {
        setEvents(data);
        setLoading(false);
      }
    })().catch((e) => {
      if (alive) {
        setError(String(e));
        setLoading(false);
      }
    });

    return () => {
      alive = false;
    };
  }, [calendarId]);

  return { calendarId, events, isLoading, error, setCalendarId };
}
