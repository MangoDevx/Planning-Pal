import { useCallback, useEffect, useState } from "react";
import type { CalendarDto, CalendarsResponse, CalendarInviteDto } from "@/lib/api/calendars";
import { fetchCalendarSummaries } from "@/lib/api/calendars";

type UseCalendarsOptions = {
  enabled?: boolean;
};

type CalendarsState = {
  calendars: CalendarDto[];
  invites: CalendarInviteDto[];
  isLoading: boolean;
  error?: string;
  refresh: () => void;
};

export function useCalendars(options: UseCalendarsOptions = {}): CalendarsState {
  const { enabled = true } = options;
  const [calendars, setCalendars] = useState<CalendarDto[]>([]);
  const [invites, setInvites] = useState<CalendarInviteDto[]>([]);
  const [isLoading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(undefined);

    fetchCalendarSummaries(controller.signal)
      .then((response: CalendarsResponse) => {
        if (!active) return;
        const list = response.Calendars ?? [];
        const pending = response.Invites ?? [];
        setCalendars(list);
        setInvites(pending);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setCalendars([]);
        setInvites([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, nonce]);

  const refresh = useCallback(() => {
    setNonce((n) => n + 1);
  }, []);

  return { calendars, invites, isLoading, error, refresh };
}
