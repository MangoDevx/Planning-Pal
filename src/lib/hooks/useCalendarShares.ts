import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchCalendarShares,
  shareCalendar,
  updateCalendarSharePermission,
  revokeCalendarShare,
} from "@/lib/api/calendars";
import type { CalendarPermissionLevel, CalendarShareDto } from "@/lib/api/calendars";

const STATUS_ORDER: Record<string, number> = {
  owner: 0,
  accepted: 1,
  pending: 2,
};

function sortShares(list: CalendarShareDto[]) {
  return [...list].sort((a, b) => {
    const statusDiff = (STATUS_ORDER[a.Status] ?? 99) - (STATUS_ORDER[b.Status] ?? 99);
    if (statusDiff !== 0) return statusDiff;
    const aLabel = a.Name?.trim() || a.Email?.trim() || "";
    const bLabel = b.Name?.trim() || b.Email?.trim() || "";
    return aLabel.localeCompare(bLabel, undefined, { sensitivity: "base" });
  });
}

type UseCalendarSharesOptions = {
  enabled?: boolean;
};

type UseCalendarSharesResult = {
  shares: CalendarShareDto[];
  isLoading: boolean;
  error?: string;
  refresh: () => void;
  invite: (email: string, permission: CalendarPermissionLevel) => Promise<CalendarShareDto>;
  changePermission: (sessionId: string, permission: CalendarPermissionLevel) => Promise<CalendarShareDto>;
  revoke: (sessionId: string) => Promise<void>;
};

export function useCalendarShares(
  calendarId: string | undefined,
  options: UseCalendarSharesOptions = {},
): UseCalendarSharesResult {
  const { enabled = true } = options;
  const [shares, setShares] = useState<CalendarShareDto[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled || !calendarId) {
      setShares([]);
      return;
    }

    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(undefined);

    fetchCalendarShares(calendarId, controller.signal)
      .then((result) => {
        if (!active) return;
        setShares(sortShares(result));
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
        setShares([]);
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [calendarId, enabled, nonce]);

  const refresh = useCallback(() => {
    setNonce((value) => value + 1);
  }, []);

  const invite = useCallback(
    async (email: string, permission: CalendarPermissionLevel) => {
      if (!calendarId) {
        throw new Error("Calendar id is required");
      }
      const next = await shareCalendar(calendarId, { email, permission });
      setShares((current) => sortShares([
        ...current.filter((share) => share.Id !== next.Id),
        next,
      ]));
      return next;
    },
    [calendarId],
  );

  const changePermission = useCallback(
    async (sessionId: string, permission: CalendarPermissionLevel) => {
      if (!calendarId) {
        throw new Error("Calendar id is required");
      }
      const updated = await updateCalendarSharePermission(calendarId, sessionId, permission);
      setShares((current) => sortShares(current.map((share) => (share.Id === updated.Id ? updated : share))));
      return updated;
    },
    [calendarId],
  );

  const revoke = useCallback(
    async (sessionId: string) => {
      if (!calendarId) {
        throw new Error("Calendar id is required");
      }
      await revokeCalendarShare(calendarId, sessionId);
      setShares((current) => current.filter((share) => share.Id !== sessionId || share.IsOwner));
    },
    [calendarId],
  );

  return useMemo(
    () => ({ shares, isLoading, error, refresh, invite, changePermission, revoke }),
    [shares, isLoading, error, refresh, invite, changePermission, revoke],
  );
}
