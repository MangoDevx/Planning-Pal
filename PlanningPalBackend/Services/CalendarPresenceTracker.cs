using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using PlanningPalBackend.Hubs;

namespace PlanningPalBackend.Services;

public sealed class CalendarPresenceTracker : ICalendarPresenceTracker
{
    private sealed class CalendarPresenceGroup
    {
        public Dictionary<Guid, CalendarPresenceParticipant> Participants { get; } = new();
        public Dictionary<Guid, int> ConnectionCounts { get; } = new();
        public Dictionary<string, Guid> ConnectionIndex { get; } = new(StringComparer.Ordinal);
    }

    private readonly Dictionary<Guid, CalendarPresenceGroup> _groups = new();
    private readonly Dictionary<string, HashSet<Guid>> _connectionCalendars = new(StringComparer.Ordinal);
    private readonly object _syncRoot = new();

    public Task<CalendarPresenceSnapshot> AddParticipantAsync(Guid calendarId, CalendarPresenceParticipant participant, string connectionId)
    {
        lock (_syncRoot)
        {
            if (!_groups.TryGetValue(calendarId, out var group))
            {
                group = new CalendarPresenceGroup();
                _groups[calendarId] = group;
            }

            var alreadyTracked = group.ConnectionIndex.TryGetValue(connectionId, out var existingUserId);
            group.ConnectionIndex[connectionId] = participant.UserId;

            if (alreadyTracked && existingUserId == participant.UserId)
            {
                if (group.Participants.TryGetValue(participant.UserId, out var existingParticipant))
                {
                    if (!string.Equals(existingParticipant.Name, participant.Name, StringComparison.Ordinal) ||
                        !string.Equals(existingParticipant.AvatarUrl, participant.AvatarUrl, StringComparison.Ordinal))
                    {
                        group.Participants[participant.UserId] = participant;
                    }
                }
                else
                {
                    group.Participants[participant.UserId] = participant;
                }

                if (!_connectionCalendars.TryGetValue(connectionId, out var trackedCalendars))
                {
                    trackedCalendars = new HashSet<Guid>();
                    _connectionCalendars[connectionId] = trackedCalendars;
                }
                trackedCalendars.Add(calendarId);

                var tracked = group.Participants.Values.ToArray();
                return Task.FromResult(new CalendarPresenceSnapshot(calendarId, tracked));
            }

            if (alreadyTracked && existingUserId != participant.UserId)
            {
                if (group.ConnectionCounts.TryGetValue(existingUserId, out var previousCount))
                {
                    if (previousCount <= 1)
                    {
                        group.ConnectionCounts.Remove(existingUserId);
                        group.Participants.Remove(existingUserId);
                    }
                    else
                    {
                        group.ConnectionCounts[existingUserId] = previousCount - 1;
                    }
                }
            }

            if (group.Participants.TryGetValue(participant.UserId, out var existing))
            {
                if (!string.Equals(existing.Name, participant.Name, StringComparison.Ordinal) ||
                    !string.Equals(existing.AvatarUrl, participant.AvatarUrl, StringComparison.Ordinal))
                {
                    group.Participants[participant.UserId] = participant;
                }
            }
            else
            {
                group.Participants[participant.UserId] = participant;
            }

            if (group.ConnectionCounts.TryGetValue(participant.UserId, out var count))
            {
                group.ConnectionCounts[participant.UserId] = count + 1;
            }
            else
            {
                group.ConnectionCounts[participant.UserId] = 1;
            }

            if (!_connectionCalendars.TryGetValue(connectionId, out var calendars))
            {
                calendars = new HashSet<Guid>();
                _connectionCalendars[connectionId] = calendars;
            }
            calendars.Add(calendarId);

            var participants = group.Participants.Values.ToArray();
            return Task.FromResult(new CalendarPresenceSnapshot(calendarId, participants));
        }
    }

    public Task<CalendarPresenceSnapshot?> RemoveParticipantAsync(Guid calendarId, string connectionId)
    {
        lock (_syncRoot)
        {
            var snapshot = RemoveParticipantInternal(calendarId, connectionId, updateConnectionCalendars: true);
            return Task.FromResult(snapshot);
        }
    }

    public Task<IReadOnlyCollection<CalendarPresenceSnapshot>> RemoveConnectionAsync(string connectionId)
    {
        lock (_syncRoot)
        {
            if (!_connectionCalendars.TryGetValue(connectionId, out var calendars) || calendars.Count == 0)
            {
                return Task.FromResult<IReadOnlyCollection<CalendarPresenceSnapshot>>(Array.Empty<CalendarPresenceSnapshot>());
            }

            var calendarIds = calendars.ToArray();
            var affected = new List<CalendarPresenceSnapshot>(calendarIds.Length);

            foreach (var calendarId in calendarIds)
            {
                var snapshot = RemoveParticipantInternal(calendarId, connectionId, updateConnectionCalendars: false);
                if (snapshot is not null)
                {
                    affected.Add(snapshot);
                }
            }

            _connectionCalendars.Remove(connectionId);
            return Task.FromResult<IReadOnlyCollection<CalendarPresenceSnapshot>>(affected);
        }
    }

    public bool IsConnectionParticipant(Guid calendarId, string connectionId)
    {
        lock (_syncRoot)
        {
            return _groups.TryGetValue(calendarId, out var group) && group.ConnectionIndex.ContainsKey(connectionId);
        }
    }

    private CalendarPresenceSnapshot? RemoveParticipantInternal(Guid calendarId, string connectionId, bool updateConnectionCalendars)
    {
        if (!_groups.TryGetValue(calendarId, out var group))
        {
            if (updateConnectionCalendars && _connectionCalendars.TryGetValue(connectionId, out var calendarsMissing))
            {
                calendarsMissing.Remove(calendarId);
                if (calendarsMissing.Count == 0)
                {
                    _connectionCalendars.Remove(connectionId);
                }
            }

            return null;
        }

        if (!group.ConnectionIndex.TryGetValue(connectionId, out var userId))
        {
            if (updateConnectionCalendars && _connectionCalendars.TryGetValue(connectionId, out var calendars))
            {
                calendars.Remove(calendarId);
                if (calendars.Count == 0)
                {
                    _connectionCalendars.Remove(connectionId);
                }
            }

            return null;
        }

        group.ConnectionIndex.Remove(connectionId);

        if (group.ConnectionCounts.TryGetValue(userId, out var count))
        {
            if (count <= 1)
            {
                group.ConnectionCounts.Remove(userId);
            }
            else
            {
                group.ConnectionCounts[userId] = count - 1;
            }
        }

        if (!group.ConnectionCounts.ContainsKey(userId))
        {
            group.Participants.Remove(userId);
        }

        if (updateConnectionCalendars && _connectionCalendars.TryGetValue(connectionId, out var calendarsExisting))
        {
            calendarsExisting.Remove(calendarId);
            if (calendarsExisting.Count == 0)
            {
                _connectionCalendars.Remove(connectionId);
            }
        }

        if (group.Participants.Count == 0 && group.ConnectionIndex.Count == 0)
        {
            _groups.Remove(calendarId);
        }

        var participants = group.Participants.Values.ToArray();
        return new CalendarPresenceSnapshot(calendarId, participants);
    }
}
