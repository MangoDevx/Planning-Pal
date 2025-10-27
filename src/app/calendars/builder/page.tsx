"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, useRef, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar as Cal, Pencil, Home, Calendar, PlusCircle, Share2, Save, ChevronRight, MessageCircle, LayoutDashboard, Globe2 } from "lucide-react";
import type { HubConnection } from "@microsoft/signalr";
import { HubConnectionBuilder } from "@microsoft/signalr";
import MonthlyCalendar from "@/app/components/MonthlyCalendar";
import CalendarTaskModal, { CalendarTaskFormValues } from "@/app/components/CalendarTaskModal";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import { useCalendar } from "@/lib/hooks/useCalendar";
import { useColors } from "@/lib/hooks/useColors";
import { useLabels } from "@/lib/hooks/useLabels";
import { saveCalendar } from "@/lib/api/calendars";
import { CalendarTask, taskDtoToCalendarTask, CALENDAR_PERMISSION, TaskStatus, timeLabelToMinutes, minutesToTimeLabel } from "@/lib/types/calendar";
import type { CalendarDto } from "@/lib/types/calendar";
import type { Label } from "@/lib/types/labels";
import SideRail from "@/app/components/SideRail";
import { buildTonePalette } from "@/lib/utils/colorPalette";
import { getUserTimeZone, formatTimeZoneLabel } from "@/lib/utils/timezone";
import ShareCalendarModal from "@/app/components/ShareCalendarModal";
import { useCalendarShares } from "@/lib/hooks/useCalendarShares";
import { getApiBaseUrl } from "@/lib/utils/apiBase";
import { sendTestTaskReminder } from "@/lib/api/notifications";
import { promptNotificationPermissionIfNeeded } from "@/lib/utils/push";
import type {
  CalendarPresenceSnapshotDto,
  CalendarPresenceParticipantDto,
  CalendarChatMessageDto,
  CalendarChatHistoryDto,
  CalendarUpdateNotificationDto,
} from "@/lib/types/realtime";

type PresenceParticipant = {
  id: string;
  name: string;
  avatarUrl?: string | null;
  accent: string;
};

type ChatMessageDto = {
  calendarId: string;
  userId: string;
  userName: string;
  avatarUrl?: string | null;
  sentAt: string;
  content: string;
};

const getInitials = (name: string) => {
  const segments = name.trim().split(/\s+/);
  if (!segments.length) return "??";
  if (segments.length === 1) return segments[0].slice(0, 2).toUpperCase();
  return `${segments[0][0]}${segments[segments.length - 1][0]}`.toUpperCase();
};

const presenceAccentPalette = [
  "bg-emerald-500/90",
  "bg-sky-500/90",
  "bg-violet-500/90",
  "bg-amber-500/90",
  "bg-rose-500/90",
  "bg-cyan-500/90",
  "bg-indigo-500/90",
] as const;

function accentFromId(identifier: string) {
  let hash = 0;
  for (let i = 0; i < identifier.length; i += 1) {
    hash = (hash * 31 + identifier.charCodeAt(i)) >>> 0;
  }
  return presenceAccentPalette[hash % presenceAccentPalette.length];
}

type MinimalUser = { id?: string | null; name?: string | null; avatarUrl?: string | null };

function participantFromUser(user: MinimalUser): PresenceParticipant {
  const id = user.id ?? "self";
  const name = user.name ?? "You";
  return {
    id,
    name,
    avatarUrl: user.avatarUrl ?? undefined,
    accent: accentFromId(id),
  };
}

function participantFromDto(dto: CalendarPresenceParticipantDto): PresenceParticipant {
  return {
    id: dto.UserId,
    name: dto.Name,
    avatarUrl: dto.AvatarUrl ?? undefined,
    accent: accentFromId(dto.UserId),
  };
}

function mergePresenceSnapshot(snapshot: CalendarPresenceSnapshotDto, selfParticipant: PresenceParticipant): PresenceParticipant[] {
  const dedup = new Map<string, PresenceParticipant>();
  dedup.set(selfParticipant.id, selfParticipant);
  snapshot.Participants.forEach((participant) => {
    dedup.set(participant.UserId, participantFromDto(participant));
  });

  const participants = Array.from(dedup.values());
  participants.sort((a, b) => {
    if (a.id === selfParticipant.id) return -1;
    if (b.id === selfParticipant.id) return 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
  return participants;
}

function chatMessageKey(userId: string, sentAt: string, content: string) {
  return `${userId}-${sentAt}-${content}`;
}

function mapChatMessage(message: CalendarChatMessageDto): ChatMessageDto {
  return {
    calendarId: message.CalendarId,
    userId: message.UserId,
    userName: message.UserName,
    avatarUrl: message.AvatarUrl ?? undefined,
    sentAt: message.SentAt,
    content: message.Content,
  };
}

function mergeCalendarWithUnsavedTasks(remote: CalendarDto, localTasks: CalendarTask[]): CalendarTask[] {
  const remoteTasks = (remote.Tasks ?? []).map((dto) => taskDtoToCalendarTask(dto, remote.Id));
  const mergedMap = new Map<string, CalendarTask>();

  remoteTasks.forEach((task) => {
    mergedMap.set(task.id, { ...task, status: "unchanged" });
  });

  const created: CalendarTask[] = [];
  const deleted: CalendarTask[] = [];

  localTasks.forEach((task) => {
    const status = task.status ?? "unchanged";
    if (status === "created") {
      created.push({ ...task, calendarId: task.calendarId ?? remote.Id, status });
      return;
    }

    if (status === "deleted") {
      mergedMap.delete(task.id);
      deleted.push({ ...task, calendarId: task.calendarId ?? remote.Id, status });
      return;
    }

    if (status === "updated") {
      const remoteTask = mergedMap.get(task.id);
      if (remoteTask) {
        mergedMap.set(task.id, {
          ...remoteTask,
          ...task,
          calendarId: remoteTask.calendarId ?? task.calendarId ?? remote.Id,
          status: "updated",
          lastUpdatedBy: remoteTask.lastUpdatedBy ?? task.lastUpdatedBy,
          lastUpdatedAt: remoteTask.lastUpdatedAt ?? task.lastUpdatedAt,
          lastUpdatedByName: remoteTask.lastUpdatedByName ?? task.lastUpdatedByName,
          lastUpdatedByTimeZone: remoteTask.lastUpdatedByTimeZone ?? task.lastUpdatedByTimeZone,
        });
      } else {
        created.push({ ...task, calendarId: task.calendarId ?? remote.Id, status });
      }
    }
  });

  const merged = [...mergedMap.values(), ...created, ...deleted];
  merged.sort(sortByStart);
  return merged;
}

/* --- Mobile side-rail substitute (same pattern as dashboard) --- */
function MobileTools() {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden sticky top-10 z-40 mx-auto w-[min(1800px,96%)]">
      <div className="glass glass-border rounded-2xl px-3 py-2 flex items-center justify-between w-full">
        <span className="text-sm font-semibold text-white/90">Tools</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-2xl px-2 py-1 ring-1 ring-white/15 bg-white/5 text-white/90"
        >
          <Cal className="h-4 w-4" /> Menu
        </button>
      </div>
      {open && (
        <div className="mt-2 glass glass-border divide-y divide-white/10">
          <Link href="/" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5"><Home className="h-4 w-4" /> Home</Link>
          <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5"><LayoutDashboard className="h-4 w-4" /> Dashboard</Link>
          <Link href="/calendars" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5"><Calendar className="h-4 w-4" /> Calendars</Link>
          <Link
            href="/calendars/builder"
            className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5"
            onClick={() => {
              void promptNotificationPermissionIfNeeded();
            }}
          >
            <PlusCircle className="h-4 w-4" /> New
          </Link>
        </div>
      )}
    </div>
  );
}

const DEBUG_NOTIFICATIONS_ENABLED = process.env.NODE_ENV !== "production";

const generateId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function combineDateAndTime(date: string, time: string) {
  const iso = `${date}T${time}`;
  const result = new Date(iso);
  return result;
}

function clampReminderLeadDays(value?: number) {
  if (typeof value !== "number" || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(30, Math.round(value)));
}

function toFormValues(task: CalendarTask): CalendarTaskFormValues {
  const date = task.start;
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    title: task.title,
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    tone: task.tone ?? "indigo",
    labelId: task.labelId,
    optional: task.optional,
    reminderEnabled: Boolean(task.reminderLeadDays ?? task.reminderTimeOfDayMinutes ?? task.reminderTimeOfDayLabel),
    reminderLeadDays: task.reminderLeadDays ?? 1,
    reminderTime: task.reminderTimeOfDayLabel ?? "09:00",
  };
}

function buildTaskFromForm(
  values: CalendarTaskFormValues,
  labels: Label[],
  existing?: CalendarTask,
  calendarId?: string,
  preferredTimeZone?: string,
): CalendarTask {
  const start = combineDateAndTime(values.date, values.time);
  start.setSeconds(0, 0);
  const end = new Date(start);
  end.setHours(end.getHours() + 1);
  const timeUtc = new Date(start.getTime());

  const labelDetail = values.labelId ? labels.find((label) => label.id === values.labelId) : undefined;
  const tone = labelDetail?.colorSlug ?? values.tone;
  const detectedTimeZone = preferredTimeZone ?? getUserTimeZone();
  const resolvedTimeZone = detectedTimeZone ?? existing?.timeZone ?? existing?.resolvedTimeZone ?? undefined;
  const sourceTimeZone = existing?.sourceTimeZone ?? resolvedTimeZone ?? detectedTimeZone ?? undefined;

  const hasExisting = Boolean(existing);

  let changed = !existing;

  if (existing) {
    if (existing.title !== values.title) changed = true;
    if (existing.tone !== tone) changed = true;
    if (existing.labelId !== labelDetail?.id) changed = true;
    if (existing.optional !== values.optional) changed = true;
    if (existing.start.getTime() !== start.getTime()) changed = true;
    if ((existing.end?.getTime() ?? 0) !== end.getTime()) changed = true;
    if (existing.resolvedTimeZone !== resolvedTimeZone) changed = true;
    if (existing.sourceTimeZone !== sourceTimeZone) changed = true;
  }

  const status: TaskStatus = !hasExisting
    ? "created"
    : existing!.status === "created"
      ? "created"
      : changed
        ? "updated"
        : "unchanged";

  const reminderLeadDays = values.reminderEnabled ? clampReminderLeadDays(values.reminderLeadDays) : null;
  const reminderMinutes = values.reminderEnabled ? timeLabelToMinutes(values.reminderTime) : null;
  const reminderLabel = values.reminderEnabled && reminderMinutes !== null ? minutesToTimeLabel(reminderMinutes) : null;

  return {
    id: existing?.id ?? generateId(),
    title: values.title,
    start,
    end,
    tone,
    color: tone,
    labelId: labelDetail?.id ?? undefined,
    labelName: labelDetail?.name ?? (values.labelId ? existing?.labelName : undefined),
    optional: values.optional,
    calendarId: existing?.calendarId ?? calendarId,
    important: existing?.important,
    weight: existing?.weight,
    timeZone: resolvedTimeZone,
    resolvedTimeZone,
    sourceTimeZone,
    timeUtc,
    lastUpdatedBy: existing?.lastUpdatedBy,
    lastUpdatedAt: existing?.lastUpdatedAt,
    lastUpdatedByName: existing?.lastUpdatedByName,
    lastUpdatedByTimeZone: resolvedTimeZone ?? existing?.lastUpdatedByTimeZone,
    status,
    reminderLeadDays,
    reminderTimeOfDayMinutes: reminderMinutes,
    reminderTimeOfDayLabel: reminderLabel,
    reminderNextFireAt: values.reminderEnabled ? existing?.reminderNextFireAt ?? null : null,
  };
}

function sortByStart(a: CalendarTask, b: CalendarTask) {
  return +a.start - +b.start;
}

const formatMessageTimestamp = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

function BuilderLoadingScaffold() {
  return (
    <main className="landing-dark min-h-svh">
      <section className="site-container py-10">
        <div className="glass glass-border rounded-2xl p-6 max-w-md">
          <div className="h-6 w-40 bg-white/15 rounded animate-pulse mb-3" />
          <div className="space-y-2">
            <div className="h-4 bg-white/10 rounded animate-pulse w-5/6" />
            <div className="h-4 bg-white/10 rounded animate-pulse w-2/3" />
          </div>
        </div>
      </section>
    </main>
  );
}

/* --- Page --- */
function CalendarBuilderPageInner() {
  const user = useAuthUser();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const calendarId = searchParams.get("id") ?? undefined;

  const [title, setTitle] = useState("Untitled calendar");
  const [syncedTitle, setSyncedTitle] = useState("Untitled calendar");
  const [editingTitle, setEditingTitle] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [tasks, setTasks] = useState<CalendarTask[]>([]);
  const [modalState, setModalState] = useState<
    | { mode: "create"; date: Date }
    | { mode: "edit"; date: Date; task: CalendarTask }
    | null
  >(null);
  const [loadError, setLoadError] = useState<string>();
  const [isSaving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const saveMessageTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [chatDraft, setChatDraft] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessageDto[]>([]);
  const [isRealtimeReady, setRealtimeReady] = useState(false);
  const seenChatMessageKeys = useRef<Set<string>>(new Set());
  const titleRef = useRef(title);
  const syncedTitleRef = useRef(syncedTitle);
  const editingTitleRef = useRef(editingTitle);
  

  const [presenceParticipants, setPresenceParticipants] = useState<PresenceParticipant[]>([]);
  const hubConnectionRef = useRef<HubConnection | null>(null);
  const joinedCalendarIdRef = useRef<string | undefined>(undefined);
  const selfParticipant = useMemo(() => {
    if (!user || user === null) return null;
    return participantFromUser(user);
  }, [user]);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    syncedTitleRef.current = syncedTitle;
  }, [syncedTitle]);

  useEffect(() => {
    editingTitleRef.current = editingTitle;
  }, [editingTitle]);


  useEffect(() => {
    return () => {
      if (saveMessageTimeoutRef.current) {
        clearTimeout(saveMessageTimeoutRef.current);
        saveMessageTimeoutRef.current = null;
      }
    };
  }, []);

  const showSaveMessage = useCallback((message: string, durationMs = 4000) => {
    if (saveMessageTimeoutRef.current) {
      clearTimeout(saveMessageTimeoutRef.current);
    }
    setSaveMessage(message);
    saveMessageTimeoutRef.current = setTimeout(() => {
      setSaveMessage(undefined);
      saveMessageTimeoutRef.current = null;
    }, durationMs);
  }, []);


  useEffect(() => {
    const existingConnection = hubConnectionRef.current;

    if (!selfParticipant) {
      setPresenceParticipants([]);
      setRealtimeReady(false);
      if (existingConnection) {
        hubConnectionRef.current = null;
        joinedCalendarIdRef.current = undefined;
        existingConnection.stop().catch(() => undefined);
      }
      return undefined;
    }

    if (!calendarId) {
      setPresenceParticipants([selfParticipant]);
      setRealtimeReady(false);
      if (existingConnection) {
        hubConnectionRef.current = null;
        joinedCalendarIdRef.current = undefined;
        existingConnection.stop().catch(() => undefined);
      }
      return undefined;
    }

    const apiBase = getApiBaseUrl();
    const hubUrl = new URL("/hubs/calendar", apiBase).toString();
    const connection = new HubConnectionBuilder()
      .withUrl(hubUrl, { withCredentials: true })
      .withAutomaticReconnect()
      .build();

    hubConnectionRef.current = connection;
    joinedCalendarIdRef.current = calendarId;
    setPresenceParticipants([selfParticipant]);
    setRealtimeReady(false);

    let active = true;

    const handleSnapshot = (snapshot: CalendarPresenceSnapshotDto) => {
      if (!active || snapshot.CalendarId !== calendarId) return;
      setPresenceParticipants(mergePresenceSnapshot(snapshot, selfParticipant));
    };

    const handleChatMessage = (message: CalendarChatMessageDto) => {
      if (!active || message.CalendarId !== calendarId) return;
      const messageKey = chatMessageKey(message.UserId, message.SentAt, message.Content);
      if (seenChatMessageKeys.current.has(messageKey)) return;
      seenChatMessageKeys.current.add(messageKey);
      setChatMessages((prev) => {
        const next = [...prev, mapChatMessage(message)];
        next.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
        return next;
      });
    };

    const handleChatHistory = (history: CalendarChatHistoryDto) => {
      if (!active || !Array.isArray(history)) return;
      setChatMessages((prev) => {
        const combined = [...prev, ...history.map(mapChatMessage)];
        const dedup = new Map<string, ChatMessageDto>();
        combined.forEach((entry) => {
          const key = chatMessageKey(entry.userId, entry.sentAt, entry.content);
          dedup.set(key, entry);
        });
        const sorted = Array.from(dedup.values()).sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
        const keyStore = seenChatMessageKeys.current;
        keyStore.clear();
        sorted.forEach((entry) => keyStore.add(chatMessageKey(entry.userId, entry.sentAt, entry.content)));
        return sorted;
      });
    };

    const handleCalendarUpdated = (notification: CalendarUpdateNotificationDto) => {
      if (!active || !calendarId) return;
      if (!notification.CalendarId || notification.CalendarId.toLowerCase() !== calendarId.toLowerCase()) return;
      const remoteCalendar = notification.Calendar;
      if (!remoteCalendar) return;

      setTasks((prev) => mergeCalendarWithUnsavedTasks(remoteCalendar, prev));

      const previousSynced = syncedTitleRef.current;
      const remoteName = remoteCalendar.Name ?? "Untitled calendar";
      setSyncedTitle(remoteName);

      const currentTitle = titleRef.current;
      const isEditing = editingTitleRef.current;
      const titleDirty = currentTitle.trim() !== previousSynced.trim();
      if (!isEditing && !titleDirty) {
        setTitle(remoteName);
      }

      if (notification.UpdatedBy !== user?.id) {
        const actorName = notification.UpdatedByName && notification.UpdatedByName.trim().length > 0
          ? notification.UpdatedByName
          : "A collaborator";
        setSaveMessage(`${actorName} updated this calendar.`);
      }
      setSaveError(undefined);
    };

    connection.on("PresenceSnapshot", handleSnapshot);
    connection.on("ChatMessageReceived", handleChatMessage);
    connection.on("ChatHistoryLoaded", handleChatHistory);
    connection.on("CalendarUpdated", handleCalendarUpdated);
    connection.onreconnecting(() => {
      if (!active) return;
      setRealtimeReady(false);
    });
    connection.onreconnected(async () => {
      if (!active) return;
      const joinedId = joinedCalendarIdRef.current;
      if (joinedId) {
        try {
          await connection.invoke("JoinCalendar", joinedId);
        } catch {
          // ignore rejoin failures; the caller will retry on next reconnect
        }
      }
      if (active) {
        setRealtimeReady(true);
      }
    });
    connection.onclose(() => {
      if (!active) return;
      setRealtimeReady(false);
    });

    connection
      .start()
      .then(async () => {
        if (!active) return;
        await connection.invoke("JoinCalendar", calendarId);
        if (active) {
          setRealtimeReady(true);
        }
      })
      .catch((error) => {
        console.error("Failed to start calendar hub:", error);
        if (active) {
          setPresenceParticipants([selfParticipant]);
          setRealtimeReady(false);
        }
      });

    return () => {
      active = false;
      connection.off("PresenceSnapshot", handleSnapshot);
      connection.off("ChatMessageReceived", handleChatMessage);
      connection.off("ChatHistoryLoaded", handleChatHistory);
      connection.off("CalendarUpdated", handleCalendarUpdated);
      const joinedId = joinedCalendarIdRef.current;
      if (joinedId) {
        connection.invoke("LeaveCalendar", joinedId).catch(() => undefined);
      }
      joinedCalendarIdRef.current = undefined;
      connection.stop().catch(() => undefined);
      setRealtimeReady(false);
      if (hubConnectionRef.current === connection) {
        hubConnectionRef.current = null;
      }
    };
  }, [calendarId, selfParticipant, user?.id]);

  const {
    calendar: loadedCalendar,
    isLoading: isFetchingCalendar,
    error: fetchError,
  } = useCalendar({
    enabled: Boolean(calendarId),
    calendarId,
  });
  const calendarIsOwner = calendarId ? Boolean(loadedCalendar?.IsOwner) : true;
  const canShare = Boolean(calendarId) && calendarIsOwner;
  const {
    shares,
    isLoading: sharesLoading,
    error: sharesError,
    invite: inviteShare,
    changePermission: updateSharePermission,
    revoke: revokeShare,
  } = useCalendarShares(canShare ? calendarId : undefined, { enabled: shareModalOpen && canShare });
  const accessLevel = loadedCalendar?.AccessLevel ?? (calendarIsOwner ? CALENDAR_PERMISSION.Editor : CALENDAR_PERMISSION.Viewer);
  const canEdit = !calendarId || calendarIsOwner || accessLevel === CALENDAR_PERMISSION.Editor;
  const activeTimeZone = useMemo(() => {
    if (loadedCalendar?.ResolvedTimeZone && loadedCalendar.ResolvedTimeZone.length > 0) {
      return loadedCalendar.ResolvedTimeZone;
    }
    return getUserTimeZone() ?? "UTC";
  }, [loadedCalendar?.ResolvedTimeZone]);
  const activeTimeZoneLabel = useMemo(() => formatTimeZoneLabel(activeTimeZone), [activeTimeZone]);
  const {
    colors,
    isLoading: colorsLoading,
    error: colorsError,
  } = useColors();
  const {
    labels,
    isLoading: labelsLoading,
    error: labelsError,
    createLabel,
    updateLabel,
    deleteLabel,
  } = useLabels();
  const tonePalette = useMemo(() => buildTonePalette(colors), [colors]);

  useEffect(() => {
    seenChatMessageKeys.current.clear();
    setChatMessages([]);
  }, [calendarId]);

  useEffect(() => {
    if (!calendarId) {
      setSyncedTitle(title);
    }
  }, [calendarId, title]);

  useEffect(() => {
    if (!calendarId) {
      setTasks([]);
      setLoadError(undefined);
      return;
    }
    if (isFetchingCalendar) {
      setLoadError(undefined);
      return;
    }
    if (fetchError) {
      setLoadError(fetchError);
      return;
    }
    if (!loadedCalendar) {
      setLoadError("Calendar not found.");
      return;
    }
    const remoteName = loadedCalendar.Name ?? "Untitled calendar";
    setTitle(remoteName);
    setSyncedTitle(remoteName);
    const mapped = loadedCalendar.Tasks.map((dto) => taskDtoToCalendarTask(dto, loadedCalendar.Id)).sort(sortByStart);
    setTasks(mapped);
    setLoadError(undefined);
    if (mapped.length) {
      const first = mapped[0];
      setCursor(new Date(first.start.getFullYear(), first.start.getMonth(), 1));
    }
  }, [calendarId, loadedCalendar, isFetchingCalendar, fetchError]);

  const handleMonthChange = (next: Date) => {
    setCursor(new Date(next.getFullYear(), next.getMonth(), 1));
  };

  const handleAddTask = (date: Date) => {
    if (!canEdit) return;
    void promptNotificationPermissionIfNeeded();
    setModalState({ mode: "create", date });
  };

  const handleEditTask = (task: CalendarTask) => {
    if (!canEdit) return;
    void promptNotificationPermissionIfNeeded();
    setModalState({ mode: "edit", date: task.start, task });
  };

  const handleSubmitTask = (values: CalendarTaskFormValues) => {
    if (!canEdit) return;
    if (!modalState) return;
    const existing = modalState.mode === "edit" ? modalState.task : undefined;
    const newTask = buildTaskFromForm(values, labels, existing, calendarId, activeTimeZone);
    if (modalState.mode === "create") {
      setTasks((prev) => [...prev, newTask].sort(sortByStart));
    } else {
      setTasks((prev) => prev.map((task) => (task.id === newTask.id ? newTask : task)).sort(sortByStart));
    }
    setSaveMessage(undefined);
    setSaveError(undefined);
  };

  const modalInitialDate = modalState?.date ?? cursor;
  const modalInitialTask = modalState && modalState.mode === "edit" ? toFormValues(modalState.task) : undefined;

  const handleDeleteTask = () => {
    if (!canEdit) return;
    if (!modalState || modalState.mode !== "edit") return;
    const targetId = modalState.task.id;
    setTasks((prev) => {
      const target = prev.find((task) => task.id === targetId);
      if (!target) return prev;
      if (target.status === "created") {
        return prev.filter((task) => task.id !== targetId);
      }
      return prev.map((task) => (task.id === targetId ? { ...task, status: "deleted" } : task));
    });
    setSaveMessage(undefined);
    setSaveError(undefined);
    setModalState(null);
  };

  const handleChatSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed || !calendarId || !isRealtimeReady) return;
    const connection = hubConnectionRef.current;
    if (!connection) return;

    connection.invoke("SendChatMessage", calendarId, trimmed).catch((error) => {
      console.error("Failed to send chat message:", error);
    });

    setChatDraft("");
  };

  const handleSave = async () => {
    if (!canEdit) return;
    const isNewCalendar = !calendarId;
    setSaving(true);
    setSaveMessage(undefined);
    setSaveError(undefined);
    try {
      const persisted = await saveCalendar({
        id: calendarId,
        name: title.trim() || "Untitled calendar",
        tasks,
      });
      const normalizedName = persisted.Name ?? title;
      if (normalizedName && normalizedName !== title) {
        setTitle(normalizedName);
      }
      if (normalizedName) {
        setSyncedTitle(normalizedName);
      }
      const syncedTasks = (persisted.Tasks ?? []).map((dto) => taskDtoToCalendarTask(dto, persisted.Id)).sort(sortByStart);
      setTasks(syncedTasks);
      if (isNewCalendar && persisted.Id) {
        const nextUrl = `${pathname}?id=${persisted.Id}`;
        router.replace(nextUrl);
        router.refresh();
      }
      const timestamp = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      showSaveMessage(`Saved at ${timestamp}`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  const handleTestNotification = useCallback(async (task: CalendarTask) => {
    if (!calendarId) {
      setSaveError("Save the calendar before sending test notifications.");
      return;
    }
    try {
      await promptNotificationPermissionIfNeeded();
      await sendTestTaskReminder(task.id, calendarId);
      showSaveMessage(`Test notification sent for "${task.title}"`);
      setSaveError(undefined);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
    }
  }, [calendarId, showSaveMessage]);

  const visibleTasks = useMemo(() => {
    const byId = new Map<string, CalendarTask>();
    for (const task of tasks) {
      if (task.status === "deleted") continue;
      if (task.start.getFullYear() !== cursor.getFullYear()) continue;
      if (task.start.getMonth() !== cursor.getMonth()) continue;
      const key = task.id ?? `${task.title}-${task.start.toISOString()}`;
      byId.set(key, task);
    }
    return Array.from(byId.values()).sort(sortByStart);
  }, [tasks, cursor]);

  const modalOpen = Boolean(modalState);
  const layoutColumns = chatOpen
    ? "md:grid-cols-[auto_minmax(0,1fr)_320px]"
    : "md:grid-cols-[auto_minmax(0,1fr)]";
  const chatIsConnected = Boolean(calendarId) && isRealtimeReady;
  const chatSendDisabled = !chatIsConnected || !chatDraft.trim();

  useEffect(() => {
    if (labelsLoading) return;
    const allowed = new Set(labels.map((label) => label.id));
    setTasks((prev) => {
      let mutated = false;
      const next = prev.map((task) => {
        if (task.labelId && !allowed.has(task.labelId)) {
          mutated = true;
          return { ...task, labelId: undefined, labelName: undefined };
        }
        return task;
      });
      return mutated ? next : prev;
    });
  }, [labels, labelsLoading]);

  // loading state remains
  if (user === undefined) {
    return <BuilderLoadingScaffold />;
  }

  if (!user) {
    if (typeof window !== "undefined") window.location.href = "/login";
    return null;
  }

  return (
    <main className="landing-dark min-h-screen md:min-h-svh">
      <MobileTools />

      <section className="w-full px-4 md:px-0 pt-0">
        <div className={`grid gap-6 md:gap-x-0 md:gap-y-0 ${layoutColumns} items-stretch min-h-[calc(100vh)] md:min-h-[calc(100svh)] w-full`}>
          <SideRail flush />

          <div className="flex min-h-full min-w-0 flex-col glass glass-border md:rounded-none md:border-x md:border-white/10">
            <div className="flex flex-col gap-4 border-b border-white/10 px-6 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {!editingTitle ? (
                    canEdit ? (
                      <button
                        className="inline-flex items-center gap-2 text-xl font-semibold text-subheader hover:opacity-90"
                        onClick={() => canEdit && setEditingTitle(true)}
                        aria-label="Edit title"
                      >
                        <Pencil className="h-4 w-4 opacity-70" />
                        {title}
                      </button>
                    ) : (
                      <span className="text-xl font-semibold text-subheader" title="Read-only">
                        {title}
                      </span>
                    )
                  ) : (
                    <input
                      autoFocus
                      className="w-full border-b border-white/20 bg-transparent text-xl font-semibold text-subheader outline-none"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      onBlur={() => setEditingTitle(false)}
                      onKeyDown={(e) => e.key === "Enter" && setEditingTitle(false)}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <div className="flex -space-x-2" aria-label="People viewing this calendar">
                    {presenceParticipants.map((participant, index) => {
                      const hasAvatar = Boolean(participant.avatarUrl);
                      return (
                        <div key={participant.id} className={index > 0 ? "-ml-2" : ""} title={participant.name}>
                          {hasAvatar && participant.avatarUrl ? (
                            <Image
                              src={participant.avatarUrl}
                              alt={`${participant.name}'s avatar`}
                              referrerPolicy="no-referrer"
                              width={32}
                              height={32}
                              className="h-8 w-8 rounded-full ring-2 ring-white/15 object-cover"
                            />
                          ) : (
                            <span
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-white/15 text-xs font-semibold uppercase text-white/90 ${participant.accent}`}
                            >
                              {getInitials(participant.name)}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {canShare && (
                    <button
                      type="button"
                      onClick={() => setShareModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 ring-1 ring-white/15 hover:text-white"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share
                    </button>
                  )}

                  {!chatOpen && (
                    <button
                      type="button"
                      onClick={() => setChatOpen(true)}
                      className="hidden md:inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 ring-1 ring-white/15 hover:text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Open chat
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <button className="text-white/90 hover:text-white">File</button>
                <button className="text-white/90 hover:text-white">Edit</button>
                <div className="ml-auto flex items-center gap-2">
                  {!canEdit && (
                    <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/60">
                      Read-only access
                    </span>
                  )}
                  {saveMessage && canEdit && <span className="text-xs text-emerald-300/80">{saveMessage}</span>}
                  {saveError && <span className="text-xs text-rose-300/80">{saveError}</span>}
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving || !canEdit}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-black hover:bg-accent/90 disabled:opacity-70"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {isSaving ? "Saving…" : "Save calendar"}
                  </button>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden px-6 py-4">
              <div className="flex h-full min-h-0 flex-col">
                <div className="mb-4 flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-2 rounded-full bg-white/8 px-3 py-1 text-[11px] font-semibold text-white/85 ring-1 ring-white/15"
                    title={`Times adjusted to ${activeTimeZoneLabel}`}
                    aria-live="polite"
                  >
                    <Globe2 className="h-3.5 w-3.5" />
                    {`Times shown in ${activeTimeZoneLabel}`}
                  </span>
                </div>
                <MonthlyCalendar
                  variant="workspace"
                  monthCursor={cursor}
                  onMonthChange={handleMonthChange}
                  tasks={visibleTasks}
                  tonePalette={tonePalette}
                  isLoading={isFetchingCalendar}
                  allowTaskActions={canEdit}
                  onAddTask={handleAddTask}
                  onEditTask={handleEditTask}
                  onTestReminder={
                    DEBUG_NOTIFICATIONS_ENABLED && calendarId ? handleTestNotification : undefined
                  }
                />
                {loadError && (
                  <p className="mt-3 text-xs text-rose-300/80">{loadError}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-white/10 bg-white/5 px-6 py-3">
              <button className="rounded-lg px-4 py-2 text-sm text-white/90 ring-1 ring-white/20 bg-white/10">
                Calendar
              </button>
              <button className="rounded-lg px-4 py-2 text-sm text-white/70 hover:text-white/90">
                Visual builder
              </button>
            </div>
          </div>

          {chatOpen && (
            <aside className="hidden md:flex min-w-0 glass glass-border flex-col overflow-hidden border-l border-white/10 md:rounded-none">
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white/90">
                  <MessageCircle className="h-4 w-4" />
                  Chat
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs text-white/70 ring-1 ring-white/10 hover:text-white"
                  aria-label="Collapse chat"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                  Hide
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
                {chatMessages.length === 0 ? (
                  <p className="text-xs italic text-white/60">
                    {chatIsConnected
                      ? "No messages yet. When teammates join, this space will keep track of your planning conversation."
                      : "Connect to a shared calendar to start chatting with your collaborators."}
                  </p>
                ) : (
                  chatMessages.map((message) => {
                    const hasAvatar = Boolean(message.avatarUrl);
                    const initials = getInitials(message.userName);
                    const isSelf = user?.id ? message.userId === user.id : false;
                    const timestamp = formatMessageTimestamp(message.sentAt);
                    const avatar = hasAvatar && message.avatarUrl ? (
                      <Image
                        src={message.avatarUrl}
                        alt={`${message.userName}'s avatar`}
                        referrerPolicy="no-referrer"
                        width={32}
                        height={32}
                        className="h-8 w-8 flex-shrink-0 rounded-full ring-1 ring-white/15 object-cover"
                      />
                    ) : (
                      <span
                        className="inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ring-1 ring-white/15 bg-white/10 text-[11px] font-semibold text-white aspect-square"
                        title={message.userName}
                      >
                        {initials}
                      </span>
                    );

                    return (
                      <div key={`${message.userId}-${message.sentAt}`} className={`flex px-1 ${isSelf ? "justify-end" : "justify-start"}`}>
                        <div className={`flex max-w-[92%] flex-col gap-1 ${isSelf ? "items-end text-right" : "items-start text-left"}`}>
                          <div className="flex items-center gap-3">
                            {!isSelf && avatar}
                            <div
                              className={`w-fit rounded-3xl px-4 py-2 text-xs ${isSelf ? "bg-emerald-400/80 text-emerald-950 ml-8" : "bg-white/10 text-white/90 mr-8"}`}
                            >
                              {message.content}
                            </div>
                            {isSelf && avatar}
                          </div>
                          <time className={`text-[11px] text-white/50 ${isSelf ? "pr-8" : "pl-8"}`}>{timestamp}</time>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                className="border-t border-white/10 px-6 py-4"
                onSubmit={handleChatSubmit}
              >
                <div className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-2 ring-1 ring-white/10 focus-within:ring-accent">
                  <input
                    type="text"
                    placeholder="Message teammates…"
                    className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none disabled:opacity-60"
                    value={chatDraft}
                    onChange={(event) => setChatDraft(event.target.value)}
                    disabled={!chatIsConnected}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-black hover:bg-accent/90 disabled:opacity-70"
                    disabled={chatSendDisabled}
                  >
                    Send
                  </button>
                </div>
              </form>
            </aside>
          )}
        </div>
      </section>

      {shareModalOpen && canShare && calendarId && (
        <ShareCalendarModal
          open={shareModalOpen}
          calendarName={title}
          shares={shares}
          isLoading={sharesLoading}
          errorMessage={sharesError}
          onInvite={inviteShare}
          onChangePermission={updateSharePermission}
          onRevoke={revokeShare}
          onClose={() => setShareModalOpen(false)}
        />
      )}

      <CalendarTaskModal
        open={modalOpen}
        mode={modalState?.mode ?? "create"}
        initialDate={modalInitialDate}
        task={modalInitialTask}
        sourceTask={modalState?.mode === "edit" ? modalState.task : undefined}
        onClose={() => setModalState(null)}
        onSubmit={handleSubmitTask}
        onDelete={modalState?.mode === "edit" ? handleDeleteTask : undefined}
        colors={colors}
        colorsError={colorsError}
        colorsLoading={colorsLoading}
        labels={labels}
        labelsError={labelsError}
        labelsLoading={labelsLoading}
        onCreateLabel={createLabel}
        onUpdateLabel={updateLabel}
        onDeleteLabel={deleteLabel}
      />
    </main>
  );
}

export default function CalendarBuilderPage() {
  return (
    <Suspense fallback={<BuilderLoadingScaffold />}>
      <CalendarBuilderPageInner />
    </Suspense>
  );
}
