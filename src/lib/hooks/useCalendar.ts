import { useCallback, useEffect, useState } from "react";
import type { CalendarDto } from "@/lib/api/calendars";
import { fetchCalendarById, fetchPriorityCalendar } from "@/lib/api/calendars";

type UseCalendarOptions = {
  enabled?: boolean;
  calendarId?: string;
};

type CalendarState = {
  calendar: CalendarDto | null;
  isLoading: boolean;
  error?: string;
  refresh: () => void;
};

export function useCalendar(options: UseCalendarOptions = {}): CalendarState {
  const { enabled = true, calendarId } = options;
  const [calendar, setCalendar] = useState<CalendarDto | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled || !calendarId) return;
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(undefined);

    fetchCalendarById(calendarId, controller.signal)
      .then((detail) => {
        if (!active) return;
        setCalendar(detail ?? null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setCalendar(null);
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

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  return { calendar, isLoading, error, refresh };
}

export function usePriorityCalendar(enabled = true): CalendarState {
  const [calendar, setCalendar] = useState<CalendarDto | null>(null);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(undefined);

    fetchPriorityCalendar(controller.signal)
      .then((detail) => {
        if (!active) return;
        setCalendar(detail);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setCalendar(null);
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

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  return { calendar, isLoading, error, refresh };
}
