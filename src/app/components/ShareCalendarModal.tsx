"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Loader2, Lock, Mail, Shield, Trash2, UserRound, X } from "lucide-react";
import type { CalendarPermissionLevel, CalendarShareDto } from "@/lib/api/calendars";
import { CALENDAR_PERMISSION } from "@/lib/types/calendar";

const PERMISSION_LABEL: Record<CalendarPermissionLevel, string> = {
  0: "Viewer",
  1: "Editor",
};

type ShareCalendarModalProps = {
  open: boolean;
  calendarName: string;
  shares: CalendarShareDto[];
  isLoading: boolean;
  onInvite: (email: string, permission: CalendarPermissionLevel) => Promise<CalendarShareDto>;
  onChangePermission: (sessionId: string, permission: CalendarPermissionLevel) => Promise<CalendarShareDto>;
  onRevoke: (sessionId: string) => Promise<void>;
  onClose: () => void;
  errorMessage?: string;
};

export default function ShareCalendarModal({
  open,
  calendarName,
  shares,
  isLoading,
  onInvite,
  onChangePermission,
  onRevoke,
  onClose,
  errorMessage,
}: ShareCalendarModalProps) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<CalendarPermissionLevel>(CALENDAR_PERMISSION.Viewer);
  const [formError, setFormError] = useState<string>();
  const [inviteSuccess, setInviteSuccess] = useState<string>();
  const [inviteBusy, setInviteBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFormError(undefined);
      setInviteSuccess(undefined);
    }
  }, [open]);

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) {
      setFormError("Email is required");
      return;
    }
    try {
      setInviteBusy(true);
      setFormError(undefined);
      setInviteSuccess(undefined);
      await onInvite(email.trim(), permission);
      setEmail("");
      setPermission(CALENDAR_PERMISSION.Viewer);
      setInviteSuccess(`Invitation email sent to ${email.trim()}.`);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : String(error));
    } finally {
      setInviteBusy(false);
    }
  };

  const handlePermissionChange = async (share: CalendarShareDto, value: CalendarPermissionLevel) => {
    try {
      setBusyId(share.Id);
      setFormError(undefined);
      await onChangePermission(share.Id, value);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async (share: CalendarShareDto) => {
    if (share.IsOwner) return;
    const label = share.Name?.trim() || share.Email || "this user";
    if (typeof window !== "undefined" && !window.confirm(`Remove ${label}? They will lose access immediately.`)) {
      return;
    }
    try {
      setBusyId(share.Id);
      setFormError(undefined);
      await onRevoke(share.Id);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusyId(null);
    }
  };

  const visibleShares = useMemo(() => shares, [shares]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-3xl glass glass-border p-6 text-white/90 shadow-xl">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Share “{calendarName}”</h2>
            <p className="text-xs text-white/60">Invite teammates by email and manage their permissions.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/70 ring-1 ring-white/15 hover:text-white"
            aria-label="Close share settings"
          >
            <X className="h-4 w-4" />
            Close
          </button>
        </header>

        <form onSubmit={handleInvite} className="mt-5 grid gap-3 rounded-2xl border border-white/12 bg-white/4 p-4">
          <div className="grid gap-2">
            <label htmlFor="share-email" className="text-xs font-semibold uppercase tracking-wide text-white/55">
              Invite by email
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-1 items-center gap-2 rounded-xl bg-black/20 px-3 py-2 ring-1 ring-white/15 focus-within:ring-accent">
                <Mail className="h-4 w-4 text-white/50" />
                <input
                  id="share-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@example.com"
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
                  required
                  autoComplete="email"
                />
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-black/20 px-3 py-2 ring-1 ring-white/15 focus-within:ring-accent">
                <Shield className="h-4 w-4 text-white/50" />
                <select
                  className="flex-1 bg-transparent text-sm text-white focus:outline-none"
                  value={permission}
                  onChange={(event) => setPermission(Number(event.target.value) as CalendarPermissionLevel)}
                >
                  <option value={CALENDAR_PERMISSION.Viewer}>Viewer</option>
                  <option value={CALENDAR_PERMISSION.Editor}>Editor</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={inviteBusy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-accent/90 disabled:opacity-70"
              >
                {inviteBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Send invite
              </button>
            </div>
          </div>
          {(formError || errorMessage) && (
            <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-200/90">
              {formError ?? errorMessage}
            </p>
          )}
          {inviteSuccess && (
            <p className="text-[11px] font-medium text-emerald-300">{inviteSuccess}</p>
          )}
        </form>

        <section className="mt-6">
          <header className="flex items-center justify-between text-xs text-white/60">
            <span className="font-semibold uppercase tracking-wide">Current access</span>
            {isLoading && (
              <span className="inline-flex items-center gap-2 text-white/70">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading…
              </span>
            )}
          </header>
          <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/12 bg-white/4">
            {visibleShares.map((share) => {
              const key = share.Id && share.Id !== "00000000-0000-0000-0000-000000000000"
                ? share.Id
                : `owner-${share.UserId ?? "owner"}`;
              const disabled = share.IsOwner || busyId === share.Id;
              const roleLabel = share.IsOwner ? "Owner" : PERMISSION_LABEL[share.Permission];
              const lastSeen = share.LastSeenAt ? new Date(share.LastSeenAt) : null;
              const lastSeenLabel = lastSeen && !Number.isNaN(+lastSeen)
                ? lastSeen.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
                : null;
              const statusChip = !share.IsOwner
                ? share.Status === "pending"
                  ? { label: "Pending invite", className: "bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/30" }
                  : share.Status === "accepted"
                    ? { label: "Accepted", className: "bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/30" }
                    : null
                : null;
              return (
                <li key={key} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-sm text-white/80">
                      {share.IsOwner ? <Lock className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white/90">
                        {share.Name?.trim() || share.Email || "Unknown user"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-white/55">
                        <span>{roleLabel}</span>
                        {statusChip && (
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusChip.className}`}>
                            {statusChip.label}
                          </span>
                        )}
                        {lastSeenLabel && <span>Last active {lastSeenLabel}</span>}
                      </div>
                    </div>
                  </div>
                  {!share.IsOwner && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-2 rounded-xl bg-black/20 px-3 py-1.5 text-xs ring-1 ring-white/15">
                        <select
                          value={share.Permission}
                          disabled={disabled}
                          onChange={(event) => handlePermissionChange(share, Number(event.target.value) as CalendarPermissionLevel)}
                          className="bg-transparent text-xs text-white focus:outline-none"
                        >
                          <option value={CALENDAR_PERMISSION.Viewer}>Viewer</option>
                          <option value={CALENDAR_PERMISSION.Editor}>Editor</option>
                        </select>
                        {busyId === share.Id && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRevoke(share)}
                        disabled={busyId === share.Id}
                        className="inline-flex items-center gap-2 rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-100 ring-1 ring-rose-400/40 hover:bg-rose-500/25 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
            {visibleShares.length === 0 && !isLoading && (
              <li className="px-4 py-6 text-sm text-white/55">
                No one else has access yet. Invite a collaborator above.
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
