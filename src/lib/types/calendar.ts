export type Tone = string;

export type CalendarPermissionLevel = 0 | 1;

export const CALENDAR_PERMISSION = {
  Viewer: 0 as CalendarPermissionLevel,
  Editor: 1 as CalendarPermissionLevel,
} as const;

export type TaskStatus = "created" | "updated" | "deleted" | "unchanged";

export type CalendarTask = {
  id: string;
  title: string;
  start: Date;
  end?: Date;
  tone?: Tone;
  color?: string;
  labelId?: string;
  labelName?: string;
  calendarId?: string;
  description?: string;
  optional?: boolean;
  weight?: number;
  lastUpdatedBy?: string;
  lastUpdatedAt?: Date;
  important?: boolean;
  timeZone?: string;
  sourceTimeZone?: string;
  resolvedTimeZone?: string;
  timeUtc?: Date;
  lastUpdatedByTimeZone?: string;
  lastUpdatedByName?: string;
  status?: TaskStatus;
  reminderLeadDays?: number | null;
  reminderTimeOfDayMinutes?: number | null;
  reminderTimeOfDayLabel?: string | null;
  reminderNextFireAt?: Date | null;
};

export type CalendarTaskDto = {
  Id?: string;
  Name: string;
  Time: string;
  Offset?: string | null;
  TimeZone?: string | null;
  SourceTimeZone?: string | null;
  ResolvedTimeZone?: string | null;
  TimeUtc?: string | null;
  LabelId?: string | null;
  LabelName?: string | null;
  Color?: string | null;
  Optional?: boolean | null;
  Weight?: number | null;
  LastUpdatedBy?: string | null;
  LastUpdatedAt?: string | null;
  LastUpdatedByTimeZone?: string | null;
  LastUpdatedByName?: string | null;
  Status?: TaskStatus | null;
  ReminderLeadDays?: number | null;
  ReminderTimeOfDayMinutes?: number | null;
  ReminderNextFireAtUtc?: string | null;
};

export type CalendarDto = {
  Id: string;
  UserId?: string;
  Name?: string;
  IsPriority?: boolean;
  UpdatedAt?: string | null;
  LastUpdatedBy?: string | null;
  LastUpdatedByName?: string | null;
  ResolvedTimeZone?: string | null;
  TaskCount?: number;
  Tasks: CalendarTaskDto[];
  IsOwner?: boolean;
  SessionId?: string | null;
  AccessLevel?: CalendarPermissionLevel;
};

export type CalendarsResponse = {
  UserID: string;
  Calendars: CalendarDto[];
  Invites?: CalendarInviteDto[];
};

export type CalendarShareDto = {
  Id: string;
  CalendarId: string;
  UserId?: string | null;
  IsOwner: boolean;
  Email?: string | null;
  Name?: string | null;
  AvatarUrl?: string | null;
  Permission: CalendarPermissionLevel;
  CreatedAt: string;
  LastSeenAt?: string | null;
  ShareToken?: string | null;
  ShareTokenExpiresAt?: string | null;
  RevokedAt?: string | null;
  RevokedByUserId?: string | null;
  Status: "owner" | "accepted" | "pending";
};

export type CalendarInviteDto = {
  SessionId: string;
  CalendarId: string;
  CalendarName: string;
  OwnerName: string;
  OwnerEmail?: string | null;
  Permission: CalendarPermissionLevel;
  CreatedAt: string;
  ExpiresAt?: string | null;
};

function normalizeOffset(offset?: string | null) {
  if (!offset) return null;
  const trimmed = offset.trim();
  if (trimmed.length === 0) return null;
  if (trimmed === "Z") return "Z";
  const sign = trimmed.startsWith("-") || trimmed.startsWith("+") ? trimmed[0] : "+";
  const digits = trimmed.replace(/[^\d]/g, "").padStart(4, "0");
  const hours = digits.slice(0, 2);
  const minutes = digits.slice(2, 4);
  return `${sign}${hours}:${minutes}`;
}

function parseDateTime(time: string, offset?: string | null) {
  if (!time) return new Date(NaN);
  if (offset) {
    const normalized = normalizeOffset(offset);
    if (normalized && !/[zZ]|([+-]\d{2}:?\d{2})$/.test(time)) {
      return new Date(`${time}${normalized}`);
    }
  }
  return new Date(time);
}

function offsetFromDate(date: Date) {
  if (Number.isNaN(+date)) return null;
  const minutes = -date.getTimezoneOffset();
  const sign = minutes >= 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const hours = String(Math.floor(abs / 60)).padStart(2, "0");
  const mins = String(abs % 60).padStart(2, "0");
  return `${sign}${hours}:${mins}`;
}

export function minutesToTimeLabel(minutes?: number | null) {
  if (typeof minutes !== "number" || Number.isNaN(minutes)) return null;
  const bounded = Math.max(0, Math.min(1439, Math.round(minutes)));
  const hours = String(Math.floor(bounded / 60)).padStart(2, "0");
  const mins = String(bounded % 60).padStart(2, "0");
  return `${hours}:${mins}`;
}

export function timeLabelToMinutes(label?: string | null) {
  if (!label) return null;
  const parts = label.split(":");
  if (parts.length < 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  const total = hours * 60 + minutes;
  if (total < 0 || total >= 1440) return null;
  return total;
}

export function taskDtoToCalendarTask(dto: CalendarTaskDto, calendarId: string): CalendarTask {
  const start = parseDateTime(dto.Time, dto.Offset);
  const end = new Date(start);
  if (!Number.isNaN(end.getTime())) {
    end.setHours(end.getHours() + 1);
  }

  const timeUtc = dto.TimeUtc ? new Date(dto.TimeUtc) : new Date(start);
  const reminderLeadDays = dto.ReminderLeadDays ?? null;
  const reminderMinutes = dto.ReminderTimeOfDayMinutes ?? null;
  const reminderLabel = minutesToTimeLabel(reminderMinutes);
  const reminderNextFireAt = dto.ReminderNextFireAtUtc ? new Date(dto.ReminderNextFireAtUtc) : null;

  return {
    id: dto.Id ?? `${calendarId}-${dto.Name}-${start.toISOString()}`,
    title: dto.Name,
    start,
    end,
    tone: dto.Color ?? undefined,
    color: dto.Color ?? undefined,
    labelId: dto.LabelId ?? undefined,
    labelName: dto.LabelName ?? undefined,
    calendarId,
    optional: dto.Optional ?? undefined,
    weight: dto.Weight ?? undefined,
    lastUpdatedBy: dto.LastUpdatedBy ?? undefined,
    lastUpdatedAt: dto.LastUpdatedAt ? new Date(dto.LastUpdatedAt) : undefined,
    important: dto.Weight ? dto.Weight >= 0.7 : undefined,
    timeZone: dto.TimeZone ?? dto.ResolvedTimeZone ?? undefined,
    sourceTimeZone: dto.SourceTimeZone ?? undefined,
    resolvedTimeZone: dto.ResolvedTimeZone ?? dto.TimeZone ?? undefined,
    timeUtc,
    lastUpdatedByTimeZone: dto.LastUpdatedByTimeZone ?? undefined,
    lastUpdatedByName: dto.LastUpdatedByName ?? undefined,
    status: dto.Status ?? "unchanged",
    reminderLeadDays,
    reminderTimeOfDayMinutes: reminderMinutes,
    reminderTimeOfDayLabel: reminderLabel,
    reminderNextFireAt: reminderNextFireAt ?? undefined,
  };
}

export function calendarTaskToDto(task: CalendarTask, fallbackTimeZone?: string | null): CalendarTaskDto {
  const timeZone = task.timeZone ?? task.resolvedTimeZone ?? fallbackTimeZone ?? null;
  const timeUtc = task.timeUtc ?? task.start;

  return {
    Id: task.id,
    Name: task.title,
    Time: task.start.toISOString(),
    Offset: offsetFromDate(task.start),
    TimeZone: timeZone,
    SourceTimeZone: task.sourceTimeZone ?? timeZone ?? null,
    ResolvedTimeZone: task.resolvedTimeZone ?? timeZone ?? null,
    TimeUtc: timeUtc.toISOString(),
    LabelId: task.labelId ?? null,
    LabelName: task.labelName ?? task.description ?? null,
    Color: task.tone ?? task.color ?? null,
    Optional: task.optional ?? null,
    Weight: task.weight ?? null,
    LastUpdatedBy: task.lastUpdatedBy ?? null,
    LastUpdatedAt: task.lastUpdatedAt ? task.lastUpdatedAt.toISOString() : null,
    LastUpdatedByTimeZone: task.lastUpdatedByTimeZone ?? null,
    LastUpdatedByName: task.lastUpdatedByName ?? null,
    Status: task.status ?? "unchanged",
    ReminderLeadDays: task.reminderLeadDays ?? null,
    ReminderTimeOfDayMinutes: task.reminderTimeOfDayMinutes
      ?? timeLabelToMinutes(task.reminderTimeOfDayLabel)
      ?? null,
  };
}
