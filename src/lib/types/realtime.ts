import type { CalendarDto } from "@/lib/types/calendar";

export type CalendarPresenceParticipantDto = {
  UserId: string;
  Name: string;
  AvatarUrl?: string | null;
};

export type CalendarPresenceSnapshotDto = {
  CalendarId: string;
  Participants: CalendarPresenceParticipantDto[];
};

export type CalendarChatMessageDto = {
  CalendarId: string;
  UserId: string;
  UserName: string;
  AvatarUrl?: string | null;
  SentAt: string;
  Content: string;
};

export type CalendarChatHistoryDto = CalendarChatMessageDto[];

export type CalendarUpdateNotificationDto = {
  CalendarId: string;
  UpdatedBy: string;
  UpdatedByName?: string | null;
  UpdatedAt: string;
  Calendar: CalendarDto;
};
