"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  Menu,
  PlusCircle,
  X,
} from "lucide-react";
import SideRail from "@/app/components/SideRail";
import CalendarSummaryCard from "@/app/components/CalendarSummaryCard";
import ShareCalendarModal from "@/app/components/ShareCalendarModal";
import { useAuthUser } from "@/lib/hooks/useAuthUser";
import { useCalendars } from "@/lib/hooks/useCalendars";
import type { CalendarDto, CalendarInviteDto } from "@/lib/api/calendars";
import { CALENDAR_PERMISSION } from "@/lib/types/calendar";
import {
  deleteCalendar,
  setPriorityCalendar,
  leaveCalendarSession,
  acceptCalendarInvite,
  declineCalendarInvite,
} from "@/lib/api/calendars";
import { useCalendarShares } from "@/lib/hooks/useCalendarShares";
import { promptNotificationPermissionIfNeeded } from "@/lib/utils/push";

type PriorityDraft = Record<string, boolean>;
type FeedbackState = { kind: "success" | "error"; message: string } | null;

function MobileTools() {
  const [open, setOpen] = useState(false);
  const handleBuilderNavigate = () => {
    void promptNotificationPermissionIfNeeded();
  };
  return (
    <div className="md:hidden sticky top-10 z-40 mx-auto w-[min(1500px,96%)]">
      <div className="glass glass-border rounded-xl px-3 py-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-white/90">Calendars</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="calendars-tools-menu"
          className="inline-flex items-center gap-2 rounded-lg px-2 py-1 ring-1 ring-white/15 bg-white/5 text-white/90"
        >
          <Menu className="h-4 w-4" />
          Menu
        </button>
      </div>
      {open && (
        <div
          id="calendars-tools-menu"
          className="mt-2 glass glass-border rounded-xl divide-y divide-white/10 overflow-hidden"
        >
          <Link href="/dashboard" className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5">
            <Home className="h-4 w-4" /> Dashboard
          </Link>
          <Link
            href="/calendars/builder"
            className="flex items-center gap-3 px-4 py-3 text-white/90 hover:bg-white/5"
            onClick={handleBuilderNavigate}
          >
            <PlusCircle className="h-4 w-4" /> New calendar
          </Link>
        </div>
      )}
    </div>
  );
}

function getCalendarName(calendar: CalendarDto) {
  const name = calendar.Name?.trim();
  return name && name.length > 0 ? name : "Untitled calendar";
}

export default function CalendarsListPage() {
  const user = useAuthUser();
  const router = useRouter();
  const { calendars, invites, isLoading, error, refresh } = useCalendars({ enabled: true });
  const [priorityDraft, setPriorityDraft] = useState<PriorityDraft>({});
  const [prioritySaving, setPrioritySaving] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const previousPositions = useRef<Record<string, DOMRect>>({});
  const [shareTarget, setShareTarget] = useState<CalendarDto | null>(null);
  const [inviteBusy, setInviteBusy] = useState<string | null>(null);

  const shareOpen = Boolean(shareTarget && (shareTarget.IsOwner ?? false));
  const shareCalendarId = shareOpen && shareTarget ? shareTarget.Id : undefined;
  const shareCalendarName = shareTarget ? getCalendarName(shareTarget) : "";
  const {
    shares,
    isLoading: sharesLoading,
    error: sharesError,
    invite: inviteShare,
    changePermission: updateSharePermission,
    revoke: revokeShare,
  } = useCalendarShares(shareCalendarId, { enabled: shareOpen });

  useEffect(() => {
    const next: PriorityDraft = {};
    for (const calendar of calendars) {
      next[calendar.Id] = calendar.IsPriority ?? false;
    }
    setPriorityDraft(next);
  }, [calendars]);

  useEffect(() => {
    if (user === null && typeof window !== "undefined") {
      router.push("/login");
    }
  }, [user, router]);

  useEffect(() => {
    if (feedback) {
      if (dismissTimer.current) {
        clearTimeout(dismissTimer.current);
        dismissTimer.current = null;
      }
      setFeedbackVisible(true);
    }
  }, [feedback]);

  useEffect(() => {
    return () => {
      if (dismissTimer.current) {
        clearTimeout(dismissTimer.current);
      }
    };
  }, []);

  const handleTogglePriority = async (calendar: CalendarDto) => {
    if (prioritySaving) return;
    const baseline: PriorityDraft = {};
    for (const cal of calendars) {
      baseline[cal.Id] = priorityDraft[cal.Id] ?? cal.IsPriority ?? false;
    }

    const current = baseline[calendar.Id] ?? calendar.IsPriority ?? false;
    const next = !current;

    const optimistic: PriorityDraft = { ...baseline };
    if (next) {
      for (const cal of calendars) {
        optimistic[cal.Id] = cal.Id === calendar.Id;
      }
    } else {
      optimistic[calendar.Id] = false;
    }

    const name = getCalendarName(calendar);

    setPriorityDraft(optimistic);
    setPrioritySaving(calendar.Id);
    setFeedback(null);
    setFeedbackVisible(false);
    try {
      await setPriorityCalendar({
        calendarId: calendar.Id,
        sessionId: calendar.SessionId ?? null,
        isPriority: next,
      });
      setFeedback({
        kind: "success",
        message: next ? `${name} is now your priority calendar.` : `${name} priority removed.`,
      });
      refresh();
    } catch (err) {
      setPriorityDraft(baseline);
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setPrioritySaving(null);
    }
  };

  const handleDelete = (calendar: CalendarDto) => {
    const name = getCalendarName(calendar);
    const isOwner = calendar.IsOwner ?? true;

    if (!isOwner) {
      if (typeof window !== "undefined" && !window.confirm(`Leave "${name}"? You can request access again later.`)) {
        return;
      }
      setFeedback(null);
      setFeedbackVisible(false);
      leaveCalendarSession(calendar.Id)
        .then(() => {
          setFeedback({ kind: "success", message: `You no longer have access to "${name}".` });
          refresh();
        })
        .catch((err: unknown) => {
          setFeedback({
            kind: "error",
            message: err instanceof Error ? err.message : String(err),
          });
        });
      return;
    }

    if (typeof window !== "undefined" && !window.confirm(`Delete "${name}"? This cannot be undone yet.`)) {
      return;
    }
    setFeedback(null);
    setFeedbackVisible(false);
    deleteCalendar(calendar.Id)
      .then(() => {
        setFeedback({ kind: "success", message: `"${name}" was deleted.` });
        refresh();
      })
      .catch((err: unknown) => {
        setFeedback({
          kind: "error",
          message: err instanceof Error ? err.message : String(err),
        });
      });
  };

  const handleAcceptInvite = async (invite: CalendarInviteDto) => {
    if (inviteBusy) return;
    setInviteBusy(invite.SessionId);
    setFeedback(null);
    setFeedbackVisible(false);
    try {
      await acceptCalendarInvite(invite.SessionId);
      setFeedback({ kind: "success", message: `You now have access to "${invite.CalendarName}".` });
      refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setInviteBusy(null);
    }
  };

  const handleDeclineInvite = async (invite: CalendarInviteDto) => {
    if (inviteBusy) return;
    setInviteBusy(invite.SessionId);
    setFeedback(null);
    setFeedbackVisible(false);
    try {
      await declineCalendarInvite(invite.SessionId);
      setFeedback({ kind: "success", message: `Invitation to "${invite.CalendarName}" declined.` });
      refresh();
    } catch (err) {
      setFeedback({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setInviteBusy(null);
    }
  };

  const dismissFeedback = () => {
    setFeedbackVisible(false);
    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
    }
    dismissTimer.current = setTimeout(() => {
      setFeedback(null);
      dismissTimer.current = null;
    }, 250);
  };

  const currentUserId = user?.id ?? null;

  const cards = calendars.map((calendar) => {
    const isPriority = priorityDraft[calendar.Id] ?? calendar.IsPriority ?? false;
    return (
      <CalendarSummaryCard
        key={calendar.Id}
        calendar={calendar}
        isPriority={isPriority}
        isUpdatingPriority={prioritySaving === calendar.Id}
        onTogglePriority={handleTogglePriority}
        onDelete={handleDelete}
        currentUserId={currentUserId}
        onShare={(cal) => setShareTarget(cal)}
        ref={(node) => {
          cardRefs.current[calendar.Id] = node;
          if (!node) {
            delete cardRefs.current[calendar.Id];
          }
        }}
      />
    );
  });

  useLayoutEffect(() => {
    const newPositions: Record<string, DOMRect> = {};
    calendars.forEach((calendar) => {
      const node = cardRefs.current[calendar.Id];
      if (!node) return;
      const rect = node.getBoundingClientRect();
      newPositions[calendar.Id] = rect;
      const prev = previousPositions.current[calendar.Id];
      if (prev) {
        const dx = prev.left - rect.left;
        const dy = prev.top - rect.top;
        if (dx || dy) {
          node.animate(
            [
              { transform: `translate(${dx}px, ${dy}px)`, opacity: 0.85 },
              { transform: "translate(0, 0)", opacity: 1 },
            ],
            {
              duration: 650,
              easing: "cubic-bezier(.22, .61, .36, 1)",
              fill: "both",
            }
          );
        }
      } else {
        node.animate(
          [
            { transform: "scale(0.92)", opacity: 0.8 },
            { transform: "scale(1)", opacity: 1 },
          ],
          { duration: 300, easing: "ease-out", fill: "both" }
        );
      }
    });
    previousPositions.current = newPositions;
  }, [calendars]);

  if (user === undefined) {
    return (
      <main className="landing-dark min-h-screen flex flex-col pb-8">
        <section className="mx-auto w-[min(1500px,96%)] flex-1 pt-12 pb-8">
          <div className="grid h-full gap-4 md:grid-cols-[auto_minmax(0,1fr)] items-start">
            <div className="hidden md:block w-[260px] self-stretch dash-side rounded-2xl p-3">
              <div className="space-y-3">
                <div className="h-10 rounded bg-white/10" />
                <div className="h-10 rounded bg-white/10" />
                <div className="h-10 rounded bg-white/10" />
              </div>
            </div>
            <div className="flex flex-col gap-4">
              <div className="glass glass-border rounded-2xl px-5 py-4 space-y-3">
                <div className="h-6 w-40 rounded bg-white/10" />
                <div className="h-4 w-64 rounded bg-white/5" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="glass glass-border rounded-2xl p-5 space-y-4 text-white/40">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="h-12 w-12 rounded-xl bg-white/10" />
                        <div className="space-y-2">
                          <div className="h-3 w-32 rounded bg-white/10" />
                          <div className="h-3 w-48 rounded bg-white/5" />
                        </div>
                      </div>
                      <div className="h-8 w-24 rounded bg-white/10" />
                    </div>
                    <div className="h-3 w-24 rounded bg-white/10" />
                    <div className="flex gap-2">
                      <div className="h-9 flex-1 rounded bg-white/10" />
                      <div className="h-9 flex-1 rounded bg-white/5" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (user === null) {
    return null;
  }

  return (
    <main className="landing-dark min-h-screen flex flex-col pb-8">
      <MobileTools />
      <section className="mx-auto w-[min(1500px,96%)] flex-1 pt-12 pb-8">
        <div className="grid h-full gap-4 md:grid-cols-[auto_minmax(0,1fr)] items-start">
          <SideRail />

          <div className="flex flex-col gap-4">
            <header className="glass glass-border rounded-2xl px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-semibold text-white">Your calendars</h1>
                <p className="text-sm text-white/70">
                  Review, prioritize, or make changes to the calendars tied to your account.
                </p>
              </div>
              <Link
                href="/calendars/builder"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-white/85 hover:bg-white/10"
                onClick={handleBuilderNavigate}
              >
                <PlusCircle className="h-4 w-4" />
                Create calendar
              </Link>
            </header>

            {invites.length > 0 && (
              <section className="glass glass-border rounded-2xl px-5 py-4 space-y-3">
                <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-white">Pending invitations</h2>
                    <p className="text-sm text-white/70">Accept or decline access requests sent to you.</p>
                  </div>
                  <span className="text-sm text-white/60">{invites.length} {invites.length === 1 ? "invite" : "invites"}</span>
                </header>
                <ul className="divide-y divide-white/10">
                  {invites.map((invite) => {
                    const createdAt = new Date(invite.CreatedAt);
                    const createdLabel = Number.isNaN(+createdAt)
                      ? null
                      : createdAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
                    const expiresAt = invite.ExpiresAt ? new Date(invite.ExpiresAt) : null;
                    const expiresLabel = expiresAt && !Number.isNaN(+expiresAt)
                      ? expiresAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
                      : null;
                    const permissionLabel = invite.Permission === CALENDAR_PERMISSION.Editor ? "Editor" : "Viewer";
                    const busy = inviteBusy === invite.SessionId;
                    return (
                      <li key={invite.SessionId} className="py-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <p className="text-base font-semibold text-white">{invite.CalendarName}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/70">
                            <span>Owner: {invite.OwnerName}</span>
                            <span>Role: {permissionLabel}</span>
                            {createdLabel && <span>Invited {createdLabel}</span>}
                            {expiresLabel && <span>Expires {expiresLabel}</span>}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleAcceptInvite(invite)}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-sm font-semibold text-emerald-100 hover:bg-emerald-500/20 disabled:opacity-60"
                          >
                            {busy ? "Working…" : "Accept"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclineInvite(invite)}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-semibold text-white/85 hover:bg-white/10 disabled:opacity-60"
                          >
                            Decline
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {feedback && (
              <div
                role="status"
                className={`glass glass-border rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4 transition-opacity duration-300 ${feedback.kind === "success"
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-100"
                  : "border-rose-400/40 bg-rose-500/10 text-rose-100"
                  } ${feedbackVisible ? "opacity-100" : "opacity-0 pointer-events-none"}`}
              >
                <span>{feedback.message}</span>
                <button
                  type="button"
                  onClick={dismissFeedback}
                  className="inline-flex items-center rounded-full border border-white/20 bg-white/10 p-1 text-white/80 hover:bg-white/20"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="glass glass-border rounded-2xl p-5 space-y-4 text-white/40">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span className="h-12 w-12 rounded-xl bg-white/10" />
                        <div className="space-y-2">
                          <div className="h-3 w-32 rounded bg-white/10" />
                          <div className="h-3 w-48 rounded bg-white/5" />
                        </div>
                      </div>
                      <div className="h-8 w-24 rounded bg-white/10" />
                    </div>
                    <div className="h-3 w-24 rounded bg-white/10" />
                    <div className="flex gap-2">
                      <div className="h-9 flex-1 rounded bg-white/10" />
                      <div className="h-9 flex-1 rounded bg-white/5" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="glass glass-border rounded-xl border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
                {error}
              </div>
            ) : cards.length === 0 ? (
              <div className="glass glass-border rounded-2xl p-6 text-white/80">
                <h2 className="text-xl font-semibold text-white">No calendars yet</h2>
                <p className="mt-2 text-sm">
                  Create your first calendar to start prioritizing tasks and events. We&apos;ll list them here once
                  they are ready.
                </p>
                <Link
                  href="/calendars/builder"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-white/85 hover:bg-white/10"
                  onClick={handleBuilderNavigate}
                >
                  <PlusCircle className="h-4 w-4" />
                  Build a calendar
                </Link>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards}</div>
            )}
          </div>
        </div>
      </section>
      {shareOpen && shareTarget && shareCalendarId && (
        <ShareCalendarModal
          open={shareOpen}
          calendarName={shareCalendarName}
          shares={shares}
          isLoading={sharesLoading}
          errorMessage={sharesError}
          onInvite={inviteShare}
          onChangePermission={updateSharePermission}
          onRevoke={revokeShare}
          onClose={() => setShareTarget(null)}
        />
      )}
    </main>
  );
}
  const handleBuilderNavigate = () => {
    void promptNotificationPermissionIfNeeded();
  };
