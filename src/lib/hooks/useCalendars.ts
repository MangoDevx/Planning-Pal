import { useCallback, useEffect, useState } from "react";
import type { CalendarDto, CalendarsResponse } from "@/lib/api/calendars";
import { fetchCalendars } from "@/lib/api/calendars";

type UseCalendarsOptions = {
  enabled?: boolean;
  calendarId?: string;
};

type CalendarsState = {
  calendars: CalendarDto[];
  isLoading: boolean;
  error?: string;
  refresh: () => void;
};

export function useCalendars(options: UseCalendarsOptions = {}): CalendarsState {
  const { enabled = true, calendarId } = options;
  const [calendars, setCalendars] = useState<CalendarDto[]>([]);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(undefined);

    fetchCalendars({
      calendarId,
      signal: controller.signal,
    })
      .then((response: CalendarsResponse) => {
        if (!active) return;
        const list = response.Calendars ?? [];
        setCalendars(list);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setCalendars([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, calendarId, nonce]);

  const refresh = useCallback(() => {
    setNonce((n) => n + 1);
  }, []);

  return { calendars, isLoading, error, refresh };
}
