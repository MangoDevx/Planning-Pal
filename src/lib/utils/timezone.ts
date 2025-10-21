let cachedTimeZone: string | null | undefined;

export function getUserTimeZone(): string | null {
  if (cachedTimeZone !== undefined) {
    return cachedTimeZone;
  }

  if (typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function") {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        cachedTimeZone = tz;
        return cachedTimeZone;
      }
    } catch {
      // Ignore lookup failures and fall back to environment hints.
    }
  }

  if (typeof process !== "undefined" && typeof process.env?.TZ === "string" && process.env.TZ.length > 0) {
    cachedTimeZone = process.env.TZ;
    return cachedTimeZone;
  }

  cachedTimeZone = null;
  return cachedTimeZone;
}

export function formatTimeZoneLabel(timeZone?: string | null): string {
  if (!timeZone) return "UTC";
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function") {
      const formatter = new Intl.DateTimeFormat(undefined, {
        timeZone,
        timeZoneName: "longGeneric",
      });
      const parts = formatter.formatToParts(new Date());
      const name = parts.find((part) => part.type === "timeZoneName")?.value;
      if (name) {
        return `${name} (${timeZone.replace(/_/g, " ")})`;
      }
    }
  } catch {
    // Ignore formatter failures and fall back to the raw identifier.
  }

  return timeZone.replace(/_/g, " ");
}
